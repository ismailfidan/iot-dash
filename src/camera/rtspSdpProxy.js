import net from 'node:net';

/**
 * TAS-Tech Streaming Server (port 8001) SDP düzeltici şeffaf RTSP TCP proxy.
 * Kamera port 8001'deki DESCRIBE yanıtında videoyu yanlışlıkla "H264/90000" olarak
 * bildirir; gerçekte H.265 (HEVC) RTP paketleri gönderir.
 * Bu proxy sadece SDP metnini "H265/90000" olarak düzeltir (sıfır transcode).
 */
export function patchSdpMessage(buf, camHost, proxyHost) {
  const sepIdx = buf.indexOf('\r\n\r\n');
  if (sepIdx === -1) return buf;

  const head = buf.subarray(0, sepIdx).toString('latin1');
  if (!/application\/sdp/i.test(head)) return buf;

  let body = buf.subarray(sepIdx + 4).toString('latin1');
  if (!body.includes('H264/90000')) return buf;

  body = body
    .replace(/H264\/90000/g, 'H265/90000')
    .replace(/s=h264\.mp4/g, 's=h265.mp4')
    .replace(/a=fmtp:96 packetization-mode=1\r?\n/g, '')
    .split(camHost)
    .join(proxyHost);

  const newBodyBuf = Buffer.from(body, 'latin1');
  const newHead = head.replace(/Content-Length:\s*\d+/i, `Content-length: ${newBodyBuf.length}`);
  return Buffer.concat([Buffer.from(newHead + '\r\n\r\n', 'latin1'), newBodyBuf]);
}

/**
 * Verilen kamera IP ve RTSP (8001) portu için yerel SDP-fix proxy başlatır.
 * listenPort = 0 verildiğinde OS boş bir yerel port atar (çoklu kamera çakışmasız çalışır).
 */
export function startRtspSdpProxy({
  camIp = '192.168.1.100',
  camPort = 8001,
  listenHost = '127.0.0.1',
  listenPort = 0,
} = {}) {
  return new Promise((resolve, reject) => {
    const camHost = `${camIp}:${camPort}`;
    let proxyHost = `${listenHost}:${listenPort}`;
    const sockets = new Set();

    const server = net.createServer((client) => {
      const upstream = net.connect(camPort, camIp);
      sockets.add(client);
      sockets.add(upstream);

      let u2cBuf = Buffer.alloc(0);
      let u2cStreaming = false;
      let c2uStreaming = false;

      client.on('data', (chunk) => {
        if (c2uStreaming || chunk[0] === 0x24) {
          c2uStreaming = true;
          upstream.write(chunk);
          return;
        }
        const rewritten = chunk.toString('latin1').split(proxyHost).join(camHost);
        upstream.write(Buffer.from(rewritten, 'latin1'));
      });

      upstream.on('data', (chunk) => {
        if (u2cStreaming) {
          client.write(chunk);
          return;
        }
        u2cBuf = Buffer.concat([u2cBuf, chunk]);

        while (u2cBuf.length > 0) {
          if (u2cBuf[0] === 0x24) {
            u2cStreaming = true;
            client.write(u2cBuf);
            u2cBuf = Buffer.alloc(0);
            return;
          }
          const sepIdx = u2cBuf.indexOf('\r\n\r\n');
          if (sepIdx === -1) break;

          const headStr = u2cBuf.subarray(0, sepIdx).toString('latin1');
          const m = headStr.match(/Content-Length:\s*(\d+)/i);
          const cl = m ? parseInt(m[1], 10) : 0;
          const totalLen = sepIdx + 4 + cl;
          if (u2cBuf.length < totalLen) break;

          const msg = u2cBuf.subarray(0, totalLen);
          u2cBuf = u2cBuf.subarray(totalLen);
          client.write(patchSdpMessage(msg, camHost, proxyHost));
        }
      });

      const cleanup = () => {
        sockets.delete(client);
        sockets.delete(upstream);
        client.destroy();
        upstream.destroy();
      };
      client.on('error', cleanup);
      upstream.on('error', cleanup);
      client.on('close', () => {
        sockets.delete(client);
        upstream.end();
      });
      upstream.on('close', () => {
        sockets.delete(upstream);
        client.end();
      });
    });

    server.once('error', reject);
    server.listen(listenPort, listenHost, () => {
      const addr = server.address();
      const actualPort = typeof addr === 'object' && addr ? addr.port : listenPort;
      proxyHost = `${listenHost}:${actualPort}`;
      resolve({
        server,
        host: listenHost,
        port: actualPort,
        close() {
          for (const sock of sockets) {
            try {
              sock.destroy();
            } catch {}
          }
          sockets.clear();
          try {
            server.close();
          } catch {}
        },
      });
    });
  });
}
