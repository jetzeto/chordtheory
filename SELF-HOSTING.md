# Manor self-hosting

This fork preserves the Keytrail app and bundled model assets from
[saint5231/chordtheory](https://github.com/saint5231/chordtheory).
The microphone/MIDI help links use the current site's base directory.

## Docker

Run `docker compose up -d --build` on CORINTHIAN. The container joins the existing
`nginx_default` proxy network and serves port 8080 internally. It starts with
Docker and does not publish a host port.

For another server, change the external network name in `compose.yml`, or publish
port 8080 behind your own HTTPS reverse proxy.

## HTTPS subpath

Nginx Proxy Manager serves the app at `https://dash.manorgame.org/keytrail/` using:

```nginx
location = /keytrail { return 301 /keytrail/; }
location ^~ /keytrail/ {
    proxy_pass http://keytrail:8080/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

The trailing slash on `proxy_pass` strips the `/keytrail/` prefix. Keep all files
in `dist/` together so the pitch worker and bundled model remain available.
The same app can also be served at a dedicated domain's root.

Progress is stored in the browser, with storage shared by the origin. There is no
server-side account database or progress-sync service. Use desktop Chrome for
Web MIDI; microphone and MIDI access still require browser permission.

## Updates

Pull reviewed upstream changes into this fork, preserve the deployment files,
then rebuild with `docker compose up -d --build`. Do not replace the bundled
third-party license or model attribution files.
