# Dino School: audio sources

In-game dinosaur vocals are downloaded by the browser from SFXMint. These are CC0 1.0, and the provider explicitly permits hotlinking in web games (as verified December 2026). The game uses four short variations with reduced volume and a user-activated sound control to support mobile Safari. If a remote MP3 cannot play, a locally generated short WebAudio chirp is used instead after the browser's audio context has been unlocked by a touch.

- `https://sfxmint.com/dl/dinosaur-roar-03.mp3` — *Cartoon Goofy Dinosaur Roar 03*, https://sfxmint.com/sounds/dinosaur-roar-03
- `https://sfxmint.com/dl/dinosaur-roar-08.mp3` — *Wet Snarl Dinosaur Roar 08*, https://sfxmint.com/sounds/dinosaur-roar-08
- `https://sfxmint.com/dl/dinosaur-roar-09.mp3` — *Heavy Snort Dinosaur Roar 09*, https://sfxmint.com/sounds/dinosaur-roar-09
- `https://sfxmint.com/dl/cartoon-squeak-04.mp3` — *Squeaky Toy Cartoon Squeak 04*, https://sfxmint.com/sounds/cartoon-squeak-04

License: https://sfxmint.com/license

Note: on two-device co-op, iPad Safari needs one local touch or a tap on the sound button to unlock audio independently on both devices. Room-authoritative game actions remain synchronized by stable button IDs and don't send audio blobs through Firebase.