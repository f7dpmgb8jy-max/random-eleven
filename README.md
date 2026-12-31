# Random Eleven

A football season simulator for phone and computer. You get a random squad and take it as far as you can, season after season. It is meant to be quite hard.

**Play now: https://f7dpmgb8jy-max.github.io/random-eleven/**

- 228 clubs in six countries: England, Spain, Italy, Germany, France and Sweden, with two divisions in each
- Domestic cups, Champions League, Europa League and Conference League, with qualifying rounds
- Buy, sell and loan players, in the summer and in a window halfway through the season
- Up to five loan players at once, if you can talk their clubs into it
- Players improve or decline depending on their own season, the team's season, playing time and age
- A budget that swings with your results, from big bonuses down to below zero
- Pre-season friendlies, derbies and a trophy room
- In English, Spanish and Swedish

The game runs in the browser. There is nothing to install and no account to create. It is saved in the browser you play in. Under **Club** you can create a save code and move your game to another device.

## Get your own copy

The whole game is one file, `index.html`. The other files are the icon for your phone's home screen.

- **Play on your computer:** download `index.html` and double-click it.
- **Host your own:** press **Fork** here on GitHub. In your copy, go to **Settings → Pages**, choose the `main` branch and save. After a minute or so you have your own link.

## På svenska

Random Eleven är ett fotbollsspel för mobil och dator. Du får ett slumpat lag och ska ta det så långt du kan, säsong efter säsong. Öppna länken ovan för att spela. Språket byter du till svenska i inställningarna.

Vill du ha en egen version laddar du ner `index.html` och dubbelklickar på den. Vill du lägga ut den själv trycker du på **Fork**, går till **Settings → Pages** i din kopia, väljer grenen `main` och sparar.

## About the content

This is an unofficial hobby project. It has no connection to EA, UEFA, the leagues, the clubs or the players. Names of clubs, players and competitions belong to their owners. Player ratings are based on EA Sports FC 27, and the market values are the game's own estimates.

## Sounds

All sounds are real recordings from Freesound, free to use under Creative Commons 0:

- Buttons: [Keyboard Key](https://freesound.org/s/867745/) by cb9382
- Whistle: [Referee whistle blow, gymnasium](https://freesound.org/s/218318/) by SpliceSound
- Penalty kick: [soccer ball kick 2 edit](https://freesound.org/s/816823/) by Luisa_Sanchez
- Transfers: [coins 05](https://freesound.org/s/336571/) by Anthousai
- Wins and trophies: [Millerntor Stadium Crowd Reaction Goal](https://freesound.org/s/829455/) by itmightgetloud

## Blixtschack

This repository also holds a second game: chess with superpowers, for two players on a phone. It lives in the folder [`blixtschack/`](blixtschack/) and is in Swedish.

**Spela: https://f7dpmgb8jy-max.github.io/random-eleven/blixtschack/**

- 30 krafter, till exempel blixt, flodvåg, meteor, mina, teleport och tidsresa
- Elva twistar, till exempel krympande bräde, oväder, portaler och fallskärm
- Underläge: välj vem som ska få hjälp, ta bort pjäser för den andra och ge krafter, extraliv, tips med mera
- Spela på samma mobil, på varsin mobil eller mot datorn

Mappen måste vara hel för att spelet ska fungera, men inget behöver byggas. Testerna körs med `node --test blixtschack/test/*.test.js`.

På varsin mobil kopplas ni ihop direkt med varandra. [PeerJS](https://peerjs.com) (MIT) öppna server används bara för att mobilerna ska hitta varandra. Typsnitten är Lilita One och Figtree (SIL Open Font License). Pjäser, ikoner och ljud är gjorda för spelet.
