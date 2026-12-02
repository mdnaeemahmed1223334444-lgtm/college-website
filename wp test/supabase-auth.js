import { createClient } from '@supabase/supabase-js';
import * as baileys from '@whiskeysockets/baileys';

const { initAuthCreds, BufferJSON, proto } = baileys;

const DEFAULT_BUCKET = process.env.SUPABASE_BUCKET || 'whatsapp-auth';
const SESSION_ID = process.env.SESSION_ID || 'college-whatsapp-session';

function getSupabaseCredentials() {
  const url =
    process.env.SUPABASE_URL ||
    process.env.PRIVATE_SUPABASE_URL ||
    process.env.MAIN_SUPABASE_URL ||
    '';
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.PRIVATE_SUPABASE_SERVICE_ROLE_KEY ||
    process.env.MAIN_SUPABASE_SERVICE_ROLE_KEY ||
    '';

  if (!url || !key || url.includes('xxxx.supabase.co')) {
    return null;
  }
  return { url: url.trim(), key: key.trim() };
}

export function isSupabaseAuthEnabled() {
  return Boolean(getSupabaseCredentials());
}

/**
 * Custom Baileys Authentication State backed by a private Supabase Storage bucket.
 * Keeps WhatsApp logged in permanently across Render Free tier restarts and spin-downs.
 */
export async function useSupabaseAuthState() {
  const credsConfig = getSupabaseCredentials();
  if (!credsConfig) {
    throw new Error('Supabase URL or Service Role Key is not configured.');
  }

  const supabase = createClient(credsConfig.url, credsConfig.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const filePath = `${SESSION_ID}/auth-state.json`;

  // 1. Ensure private bucket exists (never public!)
  const { data: buckets, error: listErr } = await supabase.storage.listBuckets();
  if (listErr) {
    throw new Error(`Supabase Storage access failed: ${listErr.message}`);
  }
  const bucketExists = (buckets || []).some((b) => b.name === DEFAULT_BUCKET);
  if (!bucketExists) {
    const { error: createErr } = await supabase.storage.createBucket(DEFAULT_BUCKET, {
      public: false,
    });
    if (createErr && !createErr.message?.toLowerCase().includes('already exists')) {
      throw new Error(`Failed to create private bucket "${DEFAULT_BUCKET}": ${createErr.message}`);
    }
    console.log(`Created private Supabase Storage bucket: ${DEFAULT_BUCKET}`);
  }

  // 2. Load existing auth-state.json from Supabase Storage (if any)
  let store = {
    creds: null,
    keys: {},
  };

  try {
    const { data: blob, error: dlErr } = await supabase.storage
      .from(DEFAULT_BUCKET)
      .download(filePath);

    if (!dlErr && blob) {
      const rawText = await blob.text();
      if (rawText && rawText.trim()) {
        const parsed = JSON.parse(rawText, BufferJSON.reviver);
        if (parsed && typeof parsed === 'object') {
          store.creds = parsed.creds || null;
          store.keys = parsed.keys && typeof parsed.keys === 'object' ? parsed.keys : {};
          console.log('Loaded existing WhatsApp session from Supabase Storage.');
        }
      }
    }
  } catch (err) {
    console.log('No previous Supabase WhatsApp session found (or failed to parse), starting fresh:', err.message);
  }

  const creds = store.creds || initAuthCreds();
  store.creds = creds;

  // 3. Serialized & debounced flush queue to prevent concurrent race conditions
  let dirty = false;
  let debounceTimer = null;
  let activeUploadPromise = null;

  async function uploadNow() {
    const payload = JSON.stringify(
      {
        creds: store.creds,
        keys: store.keys,
        updated_at: new Date().toISOString(),
      },
      BufferJSON.replacer
    );

    const { error } = await supabase.storage
      .from(DEFAULT_BUCKET)
      .upload(filePath, Buffer.from(payload, 'utf-8'), {
        upsert: true,
        contentType: 'application/json',
      });

    if (error) {
      console.error('Failed to save WhatsApp auth state to Supabase:', error.message);
      throw error;
    }
  }

  async function flushAuthState() {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }

    while (dirty || activeUploadPromise) {
      if (activeUploadPromise) {
        await activeUploadPromise.catch(() => {});
        continue;
      }

      if (!dirty) break;
      dirty = false;

      activeUploadPromise = uploadNow()
        .catch(() => {
          // Re-mark dirty so next flush retries
          dirty = true;
        })
        .finally(() => {
          activeUploadPromise = null;
        });

      await activeUploadPromise;
      if (dirty) {
        // Avoid tight retry loop if upload just failed
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
  }

  function scheduleFlush(delayMs = 400) {
    dirty = true;
    if (debounceTimer) return;
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      flushAuthState().catch(() => {});
    }, delayMs);
  }

  async function clearAuthState() {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    dirty = false;
    if (activeUploadPromise) {
      await activeUploadPromise.catch(() => {});
    }
    store.creds = initAuthCreds();
    store.keys = {};
    const { error } = await supabase.storage.from(DEFAULT_BUCKET).remove([filePath]);
    if (error) {
      console.error('Failed to clear Supabase WhatsApp session:', error.message);
    } else {
      console.log('Cleared WhatsApp session from Supabase Storage.');
    }
  }

  return {
    state: {
      creds,
      keys: {
        get: async (type, ids) => {
          const data = {};
          const categoryMap = store.keys[type] || {};
          for (const id of ids) {
            let value = categoryMap[id] ?? null;
            if (type === 'app-state-sync-key' && value) {
              value = proto.Message.AppStateSyncKeyData.fromObject(value);
            }
            data[id] = value;
          }
          return data;
        },
        set: async (data) => {
          let changed = false;
          for (const category in data) {
            if (!store.keys[category]) {
              store.keys[category] = {};
            }
            for (const id in data[category]) {
              const value = data[category][id];
              if (value) {
                store.keys[category][id] = value;
              } else {
                delete store.keys[category][id];
              }
              changed = true;
            }
          }
          if (changed) {
            scheduleFlush(400);
          }
        },
      },
    },
    saveCreds: async () => {
      store.creds = creds;
      scheduleFlush(150);
    },
    flushAuthState,
    clearAuthState,
  };
}
