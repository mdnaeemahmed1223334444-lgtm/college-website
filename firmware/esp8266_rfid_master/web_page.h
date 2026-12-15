#ifndef WEB_PAGE_H
#define WEB_PAGE_H

#include <Arduino.h>

// ------------------------------------------------------------------------------
// EMBEDDED WEB INTERFACE (HTML / CSS / JS)
// Stored in PROGMEM (Flash) to preserve ESP8266 RAM.
// 100% self-contained (zero external CDN requests — works offline at 192.168.4.1).
// ------------------------------------------------------------------------------
const char PAGE_INDEX[] PROGMEM = R"rawliteral(
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>College RFID Gate &amp; Card Writer</title>
  <style>
    :root { --primary: #0f766e; --primary-h: #115e59; --danger: #dc2626; --danger-h: #b91c1c; --bg: #f1f5f9; --card: #ffffff; --border: #e2e8f0; }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    body { background: var(--bg); color: #0f172a; padding: 14px; max-width: 620px; margin: 0 auto; line-height: 1.4; }
    header { background: linear-gradient(135deg, #0f766e, #065f46); color: #fff; padding: 18px; border-radius: 14px; margin-bottom: 14px; box-shadow: 0 4px 10px rgba(15,118,110,0.2); }
    h1 { font-size: 19px; font-weight: 700; }
    header p { font-size: 12px; opacity: 0.9; margin-top: 3px; }
    .pill-bar { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .pill { font-size: 11px; font-weight: 600; padding: 3px 9px; border-radius: 999px; background: rgba(255,255,255,0.18); color: #fff; }
    .card { background: var(--card); border-radius: 13px; padding: 16px; margin-bottom: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); border: 1px solid var(--border); }
    h2 { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; color: #334155; margin-bottom: 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    label { display: block; font-size: 12px; font-weight: 600; color: #334155; margin-bottom: 5px; }
    input, select { width: 100%; padding: 9px 11px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; margin-bottom: 10px; outline: none; background: #fff; }
    input:focus, select:focus { border-color: var(--primary); box-shadow: 0 0 0 2px rgba(15,118,110,0.15); }
    .row { display: flex; gap: 8px; align-items: center; }
    .row > * { flex: 1; }
    .btn { display: inline-block; width: 100%; padding: 10px 12px; background: var(--primary); color: #fff; border: none; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; text-align: center; }
    .btn:hover { background: var(--primary-h); }
    .btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-sec { background: #e2e8f0; color: #1e293b; }
    .btn-sec:hover { background: #cbd5e1; }
    .btn-danger { background: var(--danger); color: #fff; }
    .btn-danger:hover { background: var(--danger-h); }
    .btn-sm { width: auto; padding: 6px 10px; font-size: 12px; border-radius: 6px; }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    .b-green { background: #dcfce7; color: #166534; }
    .b-amber { background: #fef3c7; color: #92400e; }
    .b-blue  { background: #dbeafe; color: #1e40af; }
    .b-red   { background: #fee2e2; color: #991b1b; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: #f8fafc; padding: 10px; border-radius: 8px; border: 1px solid #e2e8f0; font-size: 12px; }
    .info-item span { color: #64748b; font-size: 11px; display: block; }
    .info-item strong { color: #0f172a; font-size: 13px; word-break: break-all; }
    .msg-box { margin-top: 10px; padding: 9px 11px; border-radius: 8px; font-size: 12px; display: none; }
    .saved-list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px; }
    .saved-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 9px 11px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 9px; }
    .saved-item.active { background: #f0fdf4; border-color: #86efac; }
    .saved-meta { min-width: 0; flex: 1; }
    .saved-ssid { font-size: 13px; font-weight: 700; color: #0f172a; word-break: break-word; }
    .saved-sub { font-size: 11px; color: #64748b; margin-top: 2px; }
    .saved-actions { display: flex; gap: 6px; flex-shrink: 0; }
    .pass-wrap { position: relative; margin-bottom: 10px; }
    .pass-wrap input { margin-bottom: 0; padding-right: 58px; }
    .pass-toggle { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); background: #e2e8f0; border: none; border-radius: 5px; padding: 4px 8px; font-size: 11px; font-weight: 600; color: #334155; cursor: pointer; }
    .legend { font-size: 12px; color: #334155; display: grid; gap: 5px; }
    .dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 5px; vertical-align: middle; }
    .d-b { background: #2563eb; } .d-g { background: #16a34a; } .d-r { background: #dc2626; }
    .muted { font-size: 12px; color: #64748b; margin-bottom: 10px; }
  </style>
</head>
<body>
  <header>
    <h1>Dhaka Model College — RFID Gate</h1>
    <p>Smart Attendance Scanner &amp; Card Programmer Portal</p>
    <div class="pill-bar">
      <span class="pill" id="hdrWifi">Wi-Fi: --</span>
      <span class="pill" id="hdrRfid">RC522: --</span>
      <span class="pill" id="hdrLat">Speed: --</span>
      <span class="pill" id="hdrHeap">RAM: --</span>
    </div>
  </header>

  <!-- Section 1: Live RFID Reader Status & RF Tuning -->
  <div class="card">
    <h2><span>Live RFID Reader Status</span><span id="rfidBadge" class="badge b-blue">CHECKING</span></h2>
    <div class="info-grid">
      <div class="info-item"><span>Hardware UID</span><strong id="cardUid">--</strong></div>
      <div class="info-item"><span>Card RFID Data</span><strong id="cardData">--</strong></div>
      <div class="info-item"><span>Last Scan Status</span><strong id="scanStatus">READY</strong></div>
      <div class="info-item"><span>Student Name</span><strong id="studentName">--</strong></div>
      <div class="info-item"><span>Card Type / SAK</span><strong id="cardType">--</strong></div>
      <div class="info-item"><span>RC522 Chip / Gain</span><strong id="rfChipGain">--</strong></div>
    </div>
    <div style="margin-top: 10px;">
      <label style="margin-bottom:4px;">RF Receiver Sensitivity (Auto fixes close-card overload &amp; weak fobs)</label>
      <div class="row">
        <select id="rfGainSelect" style="margin-bottom:0;" onchange="setRfGain(this.value)">
          <option value="0">Auto (Recommended: 33 / 23 / 38 / 18 / 43 dB)</option>
          <option value="3">33 dB (Standard Default)</option>
          <option value="2">23 dB (Close / Strong Card)</option>
          <option value="1">18 dB (Very Close / Anti-Overload)</option>
          <option value="4">38 dB (Medium Boost)</option>
          <option value="5">43 dB (High Boost)</option>
          <option value="6">48 dB (Max Boost)</option>
        </select>
        <button class="btn btn-sec btn-sm" style="flex:0 0 auto; padding: 9px 11px;" onclick="resetRfidReader()">Reset RF</button>
      </div>
      <div id="rfMsgBox" class="msg-box"></div>
    </div>
  </div>

  <!-- Section 2: Wi-Fi Configuration & Saved Networks -->
  <div class="card">
    <h2><span>Wi-Fi &amp; Saved Passwords</span><span id="wifiStatusBadge" class="badge b-amber">DISCONNECTED</span></h2>
    <div id="wifiIpInfo" class="muted" style="margin-bottom: 10px;">Portal always available at http://192.168.4.1</div>

    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;">
      <label style="margin:0;">Saved Wi-Fi Networks (Auto-Reconnect on Boot)</label>
      <button class="btn btn-danger btn-sm" id="btnForgetAll" onclick="forgetAllWifi()" style="display:none;">Forget All</button>
    </div>
    <div id="savedWifiList" class="saved-list">
      <div class="muted" style="margin:0;">No saved networks yet.</div>
    </div>

    <div class="row" style="margin-bottom:10px;">
      <button class="btn btn-sec" id="btnScanWifi" onclick="scanWifi()">Scan Nearby Wi-Fi</button>
      <button class="btn btn-sec" id="btnDisconnect" onclick="disconnectWifi()" style="display:none; flex:0.6;">Disconnect</button>
    </div>

    <label>Select Nearby Wi-Fi</label>
    <select id="ssidSelect" onchange="onSelectSsid(this.value)">
      <option value="">-- Click Scan Nearby Wi-Fi --</option>
    </select>

    <label>Wi-Fi Name (SSID)</label>
    <input type="text" id="ssidInput" placeholder="Enter Wi-Fi SSID" maxlength="32">

    <label>Wi-Fi Password (Saved securely in Flash)</label>
    <div class="pass-wrap">
      <input type="password" id="passInput" placeholder="Enter password (leave blank for open Wi-Fi)" maxlength="64">
      <button type="button" class="pass-toggle" onclick="togglePass()">Show</button>
    </div>

    <button class="btn" onclick="connectWifi()">Save &amp; Connect Wi-Fi</button>
    <div id="wifiMsgBox" class="msg-box"></div>
  </div>

  <!-- Section 3: Card Writer (Works Offline!) -->
  <div class="card">
    <h2><span>Write RFID Code to Card</span><span class="badge b-blue">OFFLINE READY</span></h2>
    <p class="muted">Writes up to 16 chars to MIFARE Classic 1K/4K (Block 4) or Ultralight/NTAG (Pages 4-7). Hold card flat on center of reader until Green LED lights.</p>
    <label>RFID Code (max 16 characters)</label>
    <input type="text" id="writeInput" placeholder="e.g. HRMDC-26-8503" maxlength="16">
    <div class="row">
      <button class="btn" onclick="armWriter()">Arm Card Writer</button>
      <button class="btn btn-sec" id="btnCancelWrite" onclick="cancelWriter()" style="display:none; flex:0.6;">Cancel</button>
    </div>
    <div id="writeStatusBox" style="margin-top: 10px; display: none;">
      <div id="writeBadge" class="badge b-amber">WAITING FOR CARD TAP...</div>
      <p id="writeMsg" style="font-size: 12px; color: #334155; margin-top: 4px;"></p>
    </div>
  </div>

  <!-- Section 4: Test Attendance Submit via ESP -->
  <div class="card" style="border-color: #bbf7d0; background: #f0fdf4;">
    <h2 style="color: #166534;"><span>Test Submit Attendance via ESP</span></h2>
    <p class="muted">Sends a test scan through the ESP8266 to verify Wi-Fi + backend speed.</p>
    <label>Student Code or Card Data</label>
    <input type="text" id="apiStudentInput" placeholder="e.g. STU-2026-1003 or HRMDC-26-8503" value="STU-2026-1003">
    <button class="btn" id="btnSubmitApi" onclick="submitAttendanceApi()" style="background: #16a34a;">Submit Attendance Now</button>
    <div id="apiResultBox" class="msg-box"></div>
  </div>

  <!-- Section 5: Backend Server URL -->
  <div class="card">
    <h2><span>Attendance Backend URL</span></h2>
    <label>Live API Endpoint</label>
    <input type="text" id="backendInput" placeholder="https://hrmdc.vercel.app/api/attendance/scan" maxlength="159">
    <div class="row">
      <button class="btn" onclick="saveBackend()">Save URL</button>
      <button class="btn btn-sec" onclick="resetBackend()" style="flex:0.55;">Reset Default</button>
    </div>
    <div id="backendMsgBox" class="msg-box"></div>
  </div>

  <!-- Section 6: LED Status Guide -->
  <div class="card">
    <h2><span>Tri-Color LED Guide</span></h2>
    <div class="legend">
      <div><span class="dot d-b"></span><strong>Steady Blue:</strong> Ready &amp; Wi-Fi Connected</div>
      <div><span class="dot d-b"></span><strong>Medium Blue Blink:</strong> Connecting to saved Wi-Fi</div>
      <div><span class="dot d-b"></span><strong>Slow Blue Pulse:</strong> Offline / AP Mode Only (192.168.4.1)</div>
      <div><span class="dot d-b"></span><span class="dot d-g"></span><strong>Fast Blue + Green Dance:</strong> Card Scanned &amp; Submitting!</div>
      <div><span class="dot d-g"></span><strong>Bright Green Flash + Hold:</strong> Attendance Accepted</div>
      <div><span class="dot d-g"></span><span class="dot d-b"></span><strong>Green + Blue Double Blink:</strong> Already Logged (Duplicate)</div>
      <div><span class="dot d-r"></span><strong>3x Rapid Red Blinks:</strong> Rejected / Unregistered / Offline Error</div>
      <div><span class="dot d-r"></span><span class="dot d-b"></span><strong>Red + Blue Alternating:</strong> RC522 Reader Disconnected (Auto-Recovering)</div>
    </div>
  </div>

  <script>
    var scanTimer = null;
    var backendEdited = false;
    var lastSavedWifiJson = '';
    var gainSyncDone = false;

    document.getElementById('backendInput').addEventListener('input', function() {
      backendEdited = true;
    });

    function showBox(id, text, type) {
      var box = document.getElementById(id);
      box.style.display = 'block';
      box.textContent = text;
      if (type === 'ok') { box.style.background = '#dcfce7'; box.style.color = '#166534'; }
      else if (type === 'err') { box.style.background = '#fee2e2'; box.style.color = '#991b1b'; }
      else { box.style.background = '#fef3c7'; box.style.color = '#92400e'; }
    }

    function togglePass() {
      var inp = document.getElementById('passInput');
      var btn = document.querySelector('.pass-toggle');
      if (inp.type === 'password') { inp.type = 'text'; btn.textContent = 'Hide'; }
      else { inp.type = 'password'; btn.textContent = 'Show'; }
    }

    function onSelectSsid(val) {
      if (val) document.getElementById('ssidInput').value = val;
    }

    function renderSavedNetworks(list) {
      var serialized = JSON.stringify(list || []);
      if (serialized === lastSavedWifiJson) return;
      lastSavedWifiJson = serialized;

      var container = document.getElementById('savedWifiList');
      var forgetAllBtn = document.getElementById('btnForgetAll');
      container.innerHTML = '';

      if (!list || list.length === 0) {
        forgetAllBtn.style.display = 'none';
        var empty = document.createElement('div');
        empty.className = 'muted';
        empty.style.margin = '0';
        empty.textContent = 'No saved Wi-Fi networks yet.';
        container.appendChild(empty);
        return;
      }

      forgetAllBtn.style.display = 'inline-block';
      list.forEach(function(net) {
        var row = document.createElement('div');
        row.className = 'saved-item' + (net.connected ? ' active' : '');

        var meta = document.createElement('div');
        meta.className = 'saved-meta';

        var title = document.createElement('div');
        title.className = 'saved-ssid';
        title.textContent = net.ssid;

        var sub = document.createElement('div');
        sub.className = 'saved-sub';
        var parts = [];
        if (net.connected) parts.push('Connected');
        parts.push(net.has_pass ? 'Password saved' : 'Open network');
        sub.textContent = parts.join(' • ');

        meta.appendChild(title);
        meta.appendChild(sub);

        var actions = document.createElement('div');
        actions.className = 'saved-actions';

        if (!net.connected) {
          var btnConn = document.createElement('button');
          btnConn.className = 'btn btn-sm';
          btnConn.textContent = 'Connect';
          btnConn.onclick = function() { connectSavedWifi(net.ssid); };
          actions.appendChild(btnConn);
        }

        var btnDel = document.createElement('button');
        btnDel.className = 'btn btn-danger btn-sm';
        btnDel.textContent = 'Forget';
        btnDel.onclick = function() { forgetWifi(net.ssid); };
        actions.appendChild(btnDel);

        row.appendChild(meta);
        row.appendChild(actions);
        container.appendChild(row);
      });
    }

    function updateStatus() {
      fetch('/status')
        .then(function(r) { return r.json(); })
        .then(function(d) {
          document.getElementById('cardUid').textContent = d.last_uid || '--';
          document.getElementById('cardData').textContent = d.last_data || '[Blank]';
          document.getElementById('scanStatus').textContent = d.last_status || 'READY';
          document.getElementById('studentName').textContent = d.student_name || '--';
          document.getElementById('cardType').textContent = (d.last_card_type && d.last_card_type !== '--')
            ? (d.last_card_type + ' (' + (d.last_card_sak || '--') + ')')
            : '--';
          document.getElementById('rfChipGain').textContent = (d.rfid_chip_ver || '--') + ' • ' +
            (d.rf_gain_mode === 0 ? ('Auto (' + (d.rf_gain_db || 33) + ' dB)') : ((d.rf_gain_db || 33) + ' dB'));

          if (!gainSyncDone && typeof d.rf_gain_mode === 'number') {
            document.getElementById('rfGainSelect').value = String(d.rf_gain_mode);
            gainSyncDone = true;
          }

          document.getElementById('hdrWifi').textContent = d.wifi_connected
            ? ('Wi-Fi: ' + d.wifi_ssid + ' (' + d.rssi + ' dBm)')
            : ('Wi-Fi: ' + (d.wifi_state || 'OFFLINE'));
          document.getElementById('hdrRfid').textContent = d.rfid_communicating ? 'RC522: OK' : 'RC522: FAULT';
          document.getElementById('hdrLat').textContent = d.last_latency_ms > 0 ? ('Submit: ' + d.last_latency_ms + ' ms') : 'Submit: --';
          document.getElementById('hdrHeap').textContent = 'RAM: ' + Math.round((d.free_heap || 0) / 1024) + ' KB';

          var rfidBadge = document.getElementById('rfidBadge');
          if (d.rfid_communicating) {
            rfidBadge.className = 'badge b-green';
            rfidBadge.textContent = 'READER OK';
          } else {
            rfidBadge.className = 'badge b-red';
            rfidBadge.textContent = 'CHECK WIRING';
          }

          if (!backendEdited && d.backend_url) {
            document.getElementById('backendInput').value = d.backend_url;
          }

          var badge = document.getElementById('wifiStatusBadge');
          var btnDisc = document.getElementById('btnDisconnect');
          if (d.wifi_connected) {
            badge.className = 'badge b-green';
            badge.textContent = 'CONNECTED';
            document.getElementById('wifiIpInfo').textContent = 'SSID: ' + d.wifi_ssid + ' | IP: ' + d.station_ip + ' | AP: 192.168.4.1';
            btnDisc.style.display = 'inline-block';
          } else if (d.wifi_state === 'CONNECTING' || d.wifi_state === 'SCANNING') {
            badge.className = 'badge b-blue';
            badge.textContent = d.wifi_state + '...';
            document.getElementById('wifiIpInfo').textContent = 'Trying saved Wi-Fi... Portal stays active at 192.168.4.1';
            btnDisc.style.display = 'none';
          } else {
            badge.className = 'badge b-amber';
            badge.textContent = 'AP MODE ONLY';
            document.getElementById('wifiIpInfo').textContent = 'Offline. Connect to College-RFID-AP (192.168.4.1) to configure Wi-Fi.';
            btnDisc.style.display = 'none';
          }

          renderSavedNetworks(d.saved_networks || []);

          var wBox = document.getElementById('writeStatusBox');
          var wBadge = document.getElementById('writeBadge');
          var wMsg = document.getElementById('writeMsg');
          var btnCancel = document.getElementById('btnCancelWrite');

          if (d.is_write_armed) {
            wBox.style.display = 'block';
            btnCancel.style.display = 'inline-block';
            wBadge.className = 'badge b-amber';
            wBadge.textContent = 'ARMED — TAP CARD ON READER NOW...';
            wMsg.textContent = 'Target code: ' + d.pending_write_data;
          } else if (d.last_write_status === 'SUCCESS') {
            wBox.style.display = 'block';
            btnCancel.style.display = 'none';
            wBadge.className = 'badge b-green';
            wBadge.textContent = 'SUCCESS — CARD WRITTEN';
            wMsg.textContent = 'UID: ' + d.last_written_uid + ' | Data: ' + d.last_written_data;
          } else if (d.last_write_status === 'FAILED') {
            wBox.style.display = 'block';
            btnCancel.style.display = 'none';
            wBadge.className = 'badge b-red';
            wBadge.textContent = 'WRITE FAILED — TRY AGAIN';
            wMsg.textContent = d.last_write_error
              ? d.last_write_error
              : 'Hold card flat on center of reader until Green LED lights.';
          } else {
            btnCancel.style.display = 'none';
          }
        })
        .catch(function() {});
    }

    function scanWifi() {
      var btn = document.getElementById('btnScanWifi');
      var sel = document.getElementById('ssidSelect');
      btn.disabled = true;
      btn.textContent = 'Scanning...';
      sel.innerHTML = '<option value="">Scanning nearby Wi-Fi...</option>';
      if (scanTimer) clearTimeout(scanTimer);

      function pollScan() {
        fetch('/scan-wifi')
          .then(function(r) { return r.json(); })
          .then(function(data) {
            if (data.scanning) {
              scanTimer = setTimeout(pollScan, 650);
              return;
            }
            btn.disabled = false;
            btn.textContent = 'Scan Nearby Wi-Fi';
            sel.innerHTML = '';
            var defOpt = document.createElement('option');
            defOpt.value = '';
            defOpt.textContent = '-- Choose Wi-Fi (' + (data.networks ? data.networks.length : 0) + ' found) --';
            sel.appendChild(defOpt);

            (data.networks || []).forEach(function(net) {
              var opt = document.createElement('option');
              opt.value = net.ssid;
              var label = net.ssid + ' (' + net.rssi + ' dBm)';
              if (net.saved) label += ' [Saved]';
              if (!net.encrypted) label += ' [Open]';
              opt.textContent = label;
              sel.appendChild(opt);
            });
          })
          .catch(function() {
            btn.disabled = false;
            btn.textContent = 'Scan Nearby Wi-Fi';
            showBox('wifiMsgBox', 'Wi-Fi scan failed. Please try again.', 'err');
          });
      }
      pollScan();
    }

    function connectWifi() {
      var ssid = document.getElementById('ssidInput').value.trim();
      var pass = document.getElementById('passInput').value;
      if (!ssid) { showBox('wifiMsgBox', 'Please enter or select a Wi-Fi SSID.', 'err'); return; }
      showBox('wifiMsgBox', 'Saving and connecting to ' + ssid + '...', 'info');
      fetch('/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'ssid=' + encodeURIComponent(ssid) + '&pass=' + encodeURIComponent(pass)
      })
        .then(function(r) { return r.text(); })
        .then(function(txt) {
          document.getElementById('passInput').value = '';
          showBox('wifiMsgBox', txt, 'ok');
          setTimeout(updateStatus, 800);
        })
        .catch(function() { showBox('wifiMsgBox', 'Connection request failed.', 'err'); });
    }

    function connectSavedWifi(ssid) {
      showBox('wifiMsgBox', 'Connecting to saved network ' + ssid + '...', 'info');
      fetch('/wifi/connect-saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'ssid=' + encodeURIComponent(ssid)
      })
        .then(function(r) { return r.text(); })
        .then(function(txt) {
          showBox('wifiMsgBox', txt, 'ok');
          setTimeout(updateStatus, 800);
        })
        .catch(function() { showBox('wifiMsgBox', 'Could not trigger saved Wi-Fi reconnect.', 'err'); });
    }

    function forgetWifi(ssid) {
      if (!confirm('Forget saved password for "' + ssid + '"?')) return;
      fetch('/wifi/forget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'ssid=' + encodeURIComponent(ssid)
      })
        .then(function(r) { return r.text(); })
        .then(function(txt) {
          showBox('wifiMsgBox', txt, 'ok');
          updateStatus();
        })
        .catch(function() { showBox('wifiMsgBox', 'Failed to forget network.', 'err'); });
    }

    function forgetAllWifi() {
      if (!confirm('Remove ALL saved Wi-Fi passwords from Flash? (Backend URL will be kept)')) return;
      fetch('/wifi/forget-all', { method: 'POST' })
        .then(function(r) { return r.text(); })
        .then(function(txt) {
          showBox('wifiMsgBox', txt, 'ok');
          updateStatus();
        })
        .catch(function() { showBox('wifiMsgBox', 'Failed to clear saved networks.', 'err'); });
    }

    function disconnectWifi() {
      fetch('/wifi/disconnect', { method: 'POST' })
        .then(function(r) { return r.text(); })
        .then(function(txt) {
          showBox('wifiMsgBox', txt, 'info');
          updateStatus();
        });
    }

    function saveBackend() {
      var url = document.getElementById('backendInput').value.trim();
      if (!url) { showBox('backendMsgBox', 'Please enter a valid http:// or https:// URL.', 'err'); return; }
      fetch('/set-backend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'url=' + encodeURIComponent(url)
      })
        .then(function(r) { return r.text().then(function(t) { return { ok: r.ok, txt: t }; }); })
        .then(function(res) {
          backendEdited = false;
          showBox('backendMsgBox', res.txt, res.ok ? 'ok' : 'err');
          updateStatus();
        });
    }

    function resetBackend() {
      fetch('/reset-backend', { method: 'POST' })
        .then(function(r) { return r.text(); })
        .then(function(txt) {
          backendEdited = false;
          showBox('backendMsgBox', txt, 'ok');
          updateStatus();
        });
    }

    function setRfGain(mode) {
      fetch('/set-rf-gain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'mode=' + encodeURIComponent(mode)
      })
        .then(function(r) { return r.text().then(function(t) { return { ok: r.ok, txt: t }; }); })
        .then(function(res) {
          showBox('rfMsgBox', res.txt, res.ok ? 'ok' : 'err');
          updateStatus();
        })
        .catch(function() { showBox('rfMsgBox', 'Failed to update RF gain.', 'err'); });
    }

    function resetRfidReader() {
      showBox('rfMsgBox', 'Resetting RC522 RF reader...', 'info');
      fetch('/reset-rfid', { method: 'POST' })
        .then(function(r) { return r.text().then(function(t) { return { ok: r.ok, txt: t }; }); })
        .then(function(res) {
          showBox('rfMsgBox', res.txt, res.ok ? 'ok' : 'err');
          updateStatus();
        })
        .catch(function() { showBox('rfMsgBox', 'Failed to reset RC522.', 'err'); });
    }

    function armWriter() {
      var val = document.getElementById('writeInput').value.trim();
      if (!val) { alert('Enter an RFID code to write.'); return; }
      fetch('/arm-write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(val)
      })
        .then(function(r) { return r.text().then(function(t) { return { ok: r.ok, txt: t }; }); })
        .then(function(res) {
          if (!res.ok) {
            alert('Error: ' + res.txt);
            return;
          }
          updateStatus();
        });
    }

    function cancelWriter() {
      fetch('/cancel-write', { method: 'POST' })
        .then(function() {
          document.getElementById('writeStatusBox').style.display = 'none';
          updateStatus();
        });
    }

    function submitAttendanceApi() {
      var code = document.getElementById('apiStudentInput').value.trim();
      if (!code) { showBox('apiResultBox', 'Enter a student code first.', 'err'); return; }
      var btn = document.getElementById('btnSubmitApi');
      btn.disabled = true;
      showBox('apiResultBox', 'Submitting attendance via ESP8266...', 'info');

      fetch('/api/submit-attendance?data=' + encodeURIComponent(code))
        .then(function(r) { return r.json(); })
        .then(function(d) {
          btn.disabled = false;
          var box = document.getElementById('apiResultBox');
          box.style.display = 'block';
          box.innerHTML = '';
          box.style.background = d.success ? '#dcfce7' : '#fee2e2';
          box.style.color = d.success ? '#166534' : '#991b1b';

          var strong = document.createElement('strong');
          strong.textContent = (d.success ? 'STATUS: ' : 'ERROR: ') + (d.status || 'UNKNOWN');
          box.appendChild(strong);

          if (d.student_name) {
            box.appendChild(document.createElement('br'));
            box.appendChild(document.createTextNode('Student: ' + d.student_name));
          }
          if (d.message) {
            box.appendChild(document.createElement('br'));
            box.appendChild(document.createTextNode(d.message));
          }
          updateStatus();
        })
        .catch(function(err) {
          btn.disabled = false;
          showBox('apiResultBox', 'Error calling ESP API: ' + err.message, 'err');
        });
    }

    setInterval(updateStatus, 2000);
    updateStatus();
  </script>
</body>
</html>
)rawliteral";

#endif // WEB_PAGE_H
