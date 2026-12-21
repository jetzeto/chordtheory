# Keytrail

Practice piano with live chord and voicing recognition, a circle of fifths, guided song passages and timing exercises. Try **Live → Demo** without an instrument.

## Run locally

Fork this repository, clone your fork and open a terminal in the repository root. With Python 3 installed, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://localhost:8000) in desktop Chrome. For MIDI, connect the keyboard, select MIDI keyboard in Live, press Start listening and allow access. For microphone input, choose Microphone and grant permission. Audio detection estimates pitches and can confuse harmonics. MIDI gives exact note events.

Practice data stays in the browser for each origin. A fork starts with its own progress. Changes here do not deploy to the original website.

## Project layout

- `dist/` contains the complete static app. Edit the HTML, CSS and JavaScript here and refresh the page. No package install or build is required to run it.
- `worker.js` contains the Basic Pitch worker source. The browser uses the bundled `dist/pitch.js` and loads the weights from `dist/model/`. Keep those files together. See [Basic Pitch license](dist/basic-pitch-license.txt).
- [model-training](model-training/README.md) documents the optional piano detector training and evaluation scripts.

For remote hosting, serve the contents of `dist/` over HTTPS and configure access controls separately.
