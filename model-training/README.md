# Piano detector

Training uses the Salamander Grand Piano V3 recordings by Alexander Holm, CC BY 3.0, https://archive.org/details/SalamanderGrandPianoV3 . The recordings are pitch-shifted, mixed, level-varied and augmented with noise. Only learned decision trees ship. Velocity 8 is reserved for evaluation. Supplementary tests use the local TimGM6mb soundfont via FluidSynth.

In this folder run npm ci --ignore-scripts, then python3 prep.py, fit.py and validate.py in order. Requires FFmpeg, Python, NumPy, SciPy and scikit-learn (trained on 1.8.0). Use OMP_NUM_THREADS=3 and OPENBLAS_NUM_THREADS=1. For the additional level-matched benchmark run python3 equal.py on Linux with libfluidsynth.so.3 and /usr/share/sounds/sf2/TimGM6mb.sf2.

From the project root run node model-training/judge.cjs and node model-training/judge.cjs equal. To deploy new weights, assign the JSON contents of weights.json to const pianoWeights in dist/weights.js. The baseline is version 0.4. Scores compare pitch sets including octave at one steady snapshot per case, threshold 0.50. They do not measure streaming behavior, instrument isolation or microphone quality.

A fresh 150-case set uses python3 verify.py and node model-training/judge.cjs verify. With the final decision rules, the older detector matched 10/150 (443 true note hits, 450 extras, 77 missed), and the new one matched 66/150 (471 hits, 72 extras, 49 missed). These controlled samples do not validate a particular device. The debugging sets (bench and equal) were used during revision. The final decision rules scored 99/180 and 46/120 on those sets.

Bass refinement uses bass_fit.py in this directory with the same sample preparation. It exports dist/bass.js. Run python3 bass_test.py and then, from the repository root, node model-training/bass_score.cjs. It tests held-out velocity 8 steady snapshots of six shapes. The test set informed development, so scores are regression checks only. The model is limited to Live piano audio. The MIDI and on-screen paths use exact pitches.
