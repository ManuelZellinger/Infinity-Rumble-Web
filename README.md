# Infinity Rumble — Web

Browser-Client für **möglichst jedes Gerät** (Desktop, Laptop, Chromebook, Tablet, Phone-Browser).

| Mitspielen mit | Repo |
|----------------|------|
| iPhone / Mac | [Infinity-Rumble-Swift](https://github.com/ManuelZellinger/Infinity-Rumble-Swift) |
| Android / Windows | [Infinity-Rumble-Android](https://github.com/ManuelZellinger/Infinity-Rumble-Android) |

**Protokoll:** gleiches JSON-WebSocket wie die Native-Apps (`hello` / `join` / `input` / …).

```bash
# statisch öffnen
open index.html
# oder lokal serven
python -m http.server 8080
```

Server: `python` aus dem Android-Repo `server/rumble_server.py` → in der UI `ws://HOST:8765` eintragen.
