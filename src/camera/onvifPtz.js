import http from 'node:http';

function soapWrap(inner) {
  return (
    `<?xml version="1.0" encoding="utf-8"?>` +
    `<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope" ` +
    `xmlns:tptz="http://www.onvif.org/ver20/ptz/wsdl" ` +
    `xmlns:tt="http://www.onvif.org/ver10/schema">` +
    `<s:Body>${inner}</s:Body></s:Envelope>`
  );
}

function clampVelocity(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(-1, Math.min(1, n));
}

/**
 * Bağımsız ONVIF PTZ istemcisi (harici paket gerektirmez).
 */
export function createOnvifPtzClient({
  camIp = '192.168.1.100',
  camPort = 80,
  ptzPath = '/onvif/ptz_service',
  profileToken = 'Profile_1',
  timeoutMs = 3000,
} = {}) {
  function sendSoap(xmlBody) {
    return new Promise((resolve, reject) => {
      const req = http.request(
        {
          host: camIp,
          port: camPort,
          path: ptzPath,
          method: 'POST',
          timeout: timeoutMs,
          headers: {
            'Content-Type': 'application/soap+xml; charset=utf-8',
            'Content-Length': Buffer.byteLength(xmlBody),
          },
        },
        (res) => {
          let data = '';
          res.on('data', (c) => (data += c));
          res.on('end', () => resolve({ ok: res.statusCode === 200, status: res.statusCode, body: data }));
        }
      );
      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('ONVIF PTZ zaman aşımı'));
      });
      req.write(xmlBody);
      req.end();
    });
  }

  return {
    move(x = 0, y = 0, z = 0) {
      const vx = clampVelocity(x);
      const vy = clampVelocity(y);
      const vz = clampVelocity(z);
      const xml = soapWrap(
        `<tptz:ContinuousMove>` +
          `<tptz:ProfileToken>${profileToken}</tptz:ProfileToken>` +
          `<tptz:Velocity>` +
          `<tt:PanTilt x="${vx.toFixed(2)}" y="${vy.toFixed(2)}"/>` +
          (vz ? `<tt:Zoom x="${vz.toFixed(2)}"/>` : '') +
          `</tptz:Velocity>` +
          `</tptz:ContinuousMove>`
      );
      return sendSoap(xml);
    },

    stop() {
      const xml = soapWrap(
        `<tptz:Stop>` +
          `<tptz:ProfileToken>${profileToken}</tptz:ProfileToken>` +
          `<tptz:PanTilt>true</tptz:PanTilt>` +
          `<tptz:Zoom>true</tptz:Zoom>` +
          `</tptz:Stop>`
      );
      return sendSoap(xml);
    },

    gotoPreset(token) {
      const safe = String(token).replace(/[^0-9a-zA-Z_-]/g, '').slice(0, 12) || '1';
      return sendSoap(
        soapWrap(
          `<tptz:GotoPreset>` +
            `<tptz:ProfileToken>${profileToken}</tptz:ProfileToken>` +
            `<tptz:PresetToken>${safe}</tptz:PresetToken>` +
            `</tptz:GotoPreset>`
        )
      );
    },

    setPreset(token) {
      const safe = String(token).replace(/[^0-9a-zA-Z_-]/g, '').slice(0, 12) || '1';
      return sendSoap(
        soapWrap(
          `<tptz:SetPreset>` +
            `<tptz:ProfileToken>${profileToken}</tptz:ProfileToken>` +
            `<tptz:PresetToken>${safe}</tptz:PresetToken>` +
            `</tptz:SetPreset>`
        )
      );
    },

    gotoHome() {
      return sendSoap(
        soapWrap(`<tptz:GotoHomePosition><tptz:ProfileToken>${profileToken}</tptz:ProfileToken></tptz:GotoHomePosition>`)
      );
    },

    getStatus() {
      return sendSoap(
        soapWrap(`<tptz:GetStatus><tptz:ProfileToken>${profileToken}</tptz:ProfileToken></tptz:GetStatus>`)
      );
    },
  };
}
