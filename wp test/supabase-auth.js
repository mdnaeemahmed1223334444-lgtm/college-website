import { createClient } from '@supabase/supabase-js';
import * as baileys from '@whiskeysockets/baileys';

const { initAuthCreds, BufferJSON, proto } = baileys;

const DEFAULT_BUCKET = process.env.SUPABASE_BUCKET || 'whatsapp-auth';
const DEFAULT_SESSION = process.env.SESSION_ID || 'college-whatsapp-session';

let cachedSupabaseClient = null;
let bucketInitPromise = null;

export function sanitizeSessionId(raw) {
  if (
    !raw ||
    raw === 'default' ||
    raw === 'main' ||
    raw === 'college-whatsapp-session'
  ) {
    return DEFAULT_SESSION.replace(/[^a-zA-Z0-9_-]/g, '_');
  }
  const clean = String(raw)
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 80);
  return clean || DEFAULT_SESSION.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function getDefaultSessionId() {
  return sanitizeSessionId(DEFAULT_SESSION);
}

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

function getSupabaseClient() {
  if (cachedSupabaseClient) return cachedSupabaseClient;
  const credsConfig = getSupabaseCredentials();
  if (!credsConfig) {
    throw new Error('Supabase URL or Service Role Key is not configured.');
  }
  cachedSupabaseClient = createClient(credsConfig.url, credsConfig.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedSupabaseClient;
}

async function ensurePrivateBucket(supabase) {
  if (bucketInitPromise) return bucketInitPromise;
  bucketInitPromise = (async () => {
    const { data: buckets, error: listErr } = await supabase.storage.listBuckets();
    if (listErr) {
      bucketInitPromise = null;
      throw new Error(`Supabase Storage access failed: ${listErr.message}`);
    }
    const bucketExists = (buckets || []).some((b) => b.name === DEFAULT_BUCKET);
    if (!bucketExists) {
      const { error: createErr } = await supabase.storage.createBucket(DEFAULT_BUCKET, {
        public: false,
      });
      if (createErr && !createErr.message?.toLowerCase().includes('already exists')) {
        bucketInitPromise = null;
        throw new Error(`Failed to create private bucket "${DEFAULT_BUCKET}": ${createErr.message}`);
      }
      console.log(`Created private Supabase Storage bucket: ${DEFAULT_BUCKET}`);
    }
  })();
  return bucketInitPromise;
}

/**
 * Lists all saved WhatsApp session IDs stored inside the private Supabase bucket.
 * Used at boot & morning warmup (/login) to automatically restore every teacher & college session.
 */
export async function listStoredSupabaseSessions() {
  if (!isSupabaseAuthEnabled()) return [];
  try {
    const supabase = getSupabaseClient();
    await ensurePrivateBucket(supabase);
    const { data, error } = await supabase.storage.from(DEFAULT_BUCKET).list('', {
      limit: 200,
    });
    if (error || !Array.isArray(data)) return [];
    // Folders in Supabase storage have id === null or metadata === null
    const sessionIds = [];
    for (const item of data) {
      if (!item?.name || item.name.startsWith('.')) continue;
      const clean = sanitizeSessionId(item.name);
      // Verify auth-state.json exists inside this session folder
      const { data: files } = await supabase.storage
        .from(DEFAULT_BUCKET)
        .list(clean, { limit: 10 });
      if ((files || []).some((f) => f.name === 'auth-state.json')) {
        sessionIds.push(clean);
      }
    }
    return sessionIds;
  } catch (err) {
    console.error('listStoredSupabaseSessions error:', err.message);
    return [];
  }
}

/**
 * Quickly checks whether a session has saved credentials (`auth-state.json`) in Supabase Storage
 * without opening a Baileys socket.
 */
export async function hasStoredSupabaseSession(sessionId) {
  if (!isSupabaseAuthEnabled()) return false;
  try {
    const cleanId = sanitizeSessionId(sessionId);
    const supabase = getSupabaseClient();
    await ensurePrivateBucket(supabase);
    const { data: files, error } = await supabase.storage
      .from(DEFAULT_BUCKET)
      .list(cleanId, { limit: 10 });
    if (error || !Array.isArray(files)) return false;
    return files.some((f) => f.name === 'auth-state.json');
  } catch {
    return false;
  }
}

/**
 * Deletes a specific session's auth-state.json directly from Supabase Storage.
 */
export async function deleteSupabaseSessionFile(sessionId) {
  if (!isSupabaseAuthEnabled()) return;
  try {
    const cleanId = sanitizeSessionId(sessionId);
    const supabase = getSupabaseClient();
    await ensurePrivateBucket(supabase);
    await supabase.storage.from(DEFAULT_BUCKET).remove([`${cleanId}/auth-state.json`]);
  } catch (err) {
    console.error('deleteSupabaseSessionFile error:', err.message);
  }
}

/**
 * Custom multi-session Baileys Authentication State backed by a private Supabase Storage bucket.
 * Each session (main college OR guide teacher) is isolated at `${sessionId}/auth-state.json`.
 */
export async function useSupabaseAuthState(sessionId, options = {}) {
  const { forceFresh = false } = options;
  const cleanId = sanitizeSessionId(sessionId);
  const supabase = getSupabaseClient();
  await ensurePrivateBucket(supabase);

  const filePath = `${cleanId}/auth-state.json`;

  let store = {
    creds: null,
    keys: {},
  };
  let hasExistingSession = false;

  if (!forceFresh) {
    try {
      const { data: blob, error: dlErr } = await supabase.storage
        .from(DEFAULT_BUCKET)
        .download(filePath);

      if (!dlErr && blob) {
        const rawText = await blob.text();
        if (rawText && rawText.trim()) {
          const parsed = JSON.parse(rawText, BufferJSON.reviver);
          if (parsed && typeof parsed === 'object') {
            const isValidRegistered = Boolean(
              parsed.creds?.registered && parsed.creds?.me?.id && parsed.creds?.account
            );
            if (isValidRegistered) {
              store.creds = parsed.creds;
              store.keys = parsed.keys && typeof parsed.keys === 'object' ? parsed.keys : {};
              hasExistingSession = true;
              console.log(`[${cleanId}] Loaded registered WhatsApp session from Supabase Storage.`);
            } else {
              console.log(`[${cleanId}] Ignoring incomplete/unregistered Supabase auth state; starting fresh.`);
            }
          }
        }
      }
    } catch (err) {
      console.log(`[${cleanId}] No previous Supabase session found, starting fresh:`, err.message);
    }
  } else {
    console.log(`[${cleanId}] Starting clean unregistered auth state for fresh pairing.`);
  }

  const creds = store.creds || initAuthCreds();
  store.creds = creds;

  let dirty = false;
  let debounceTimer = null;
  let activeUploadPromise = null;

  async function uploadNow() {
    // Only persist to Supabase once WhatsApp actually confirmed pairing (registered / account present)
    // so aborted or expired pairing codes never poison future logins.
    if (!store.creds?.registered && !store.creds?.account) {
      return;
    }

    const payload = JSON.stringify(
      {
        session_id: cleanId,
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
      console.error(`[${cleanId}] Failed to save WhatsApp auth state to Supabase:`, error.message);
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
          dirty = true;
        })
        .finally(() => {
          activeUploadPromise = null;
        });

      await activeUploadPromise;
      if (dirty) {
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
      console.error(`[${cleanId}] Failed to clear Supabase WhatsApp session:`, error.message);
    } else {
      console.log(`[${cleanId}] Cleared WhatsApp session from Supabase Storage.`);
    }
  }

  const stateObj = {
    creds,
    keys: {
      get: async (type, ids) => {
        const data = {};
        const categoryMap = store.keys[type] || {};
        for (const id of ids) {
          let value = categoryMap[id];
          if (type === 'app-state-sync-key' && value) {
            value = proto.Message.AppStateSyncKeyData.fromObject(value);
          }
          if (value !== null && value !== undefined) {
            data[id] = value;
          }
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
      clear: async () => {
        store.keys = {};
        scheduleFlush(200);
      },
      list: async function* (type) {
        const categoryMap = store.keys[type] || {};
        for (const [id, rawVal] of Object.entries(categoryMap)) {
          let value = rawVal;
          if (type === 'app-state-sync-key' && value) {
            value = proto.Message.AppStateSyncKeyData.fromObject(value);
          }
          if (value !== null && value !== undefined) {
            yield [id, value];
          }
        }
      },
      listIds: async function* (type) {
        const categoryMap = store.keys[type] || {};
        for (const id of Object.keys(categoryMap)) {
          yield id;
        }
      },
    },
  };

  return {
    sessionId: cleanId,
    hasExistingSession,
    state: stateObj,
    saveCreds: async () => {
      store.creds = stateObj.creds;
      scheduleFlush(150);
    },
    flushAuthState,
    clearAuthState,
  };
}
