<script setup lang="ts">
import { MODE_CHOICES, MODE_SWITCHES } from "../modes";

const KEYS: [string[], string][] = [
    [["←", "→"], "Move"],
    [["↑", "X"], "Turn right"],
    [["Z"], "Turn left"],
    [["↓"], "Down"],
    [["Space"], "Drop"],
    [["C", "Shift"], "Hold"],
    [["P", "Esc"], "Pause"],
];
const GESTURES = [
    ["Drag sideways", "Move"],
    ["Tap left or right side", "Turn"],
    ["Drag down", "Down"],
    ["Flick down", "Drop"],
    ["Tap the Hold box", "Hold"],
];
const SETTINGS = [
    ["sound", "Sound effects"],
    ["music", "Music"],
    ["vibration", "Vibration"],
    ["buttons", "On-screen buttons"],
];
</script>

<template>
    <div class="tetris-logo"></div>
    <button type="button" class="holding" data-target="holdButton" aria-label="Hold">
        <span>Hold</span>
        <canvas id="holding" data-target="holdingCanvas"></canvas>
    </button>
    <div class="info">
        <button type="button" class="round" data-target="pauseButton" aria-label="Pause">
            <svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" /></svg>
        </button>
        <div class="numbers">
            <p>Score <span id="score" data-target="score">0</span></p>
            <p class="level">Level <span data-target="level">1</span></p>
        </div>
        <button
            type="button"
            class="round mute"
            data-target="muteButton"
            aria-label="Mute"
            aria-pressed="false"
        >
            <svg viewBox="0 0 24 24">
                <path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" />
                <path class="when-on" d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
                <path class="when-off" d="M16 9.5l5 5M21 9.5l-5 5" />
            </svg>
        </button>
    </div>
    <div class="next">
        <span>Next</span>
        <canvas id="next" data-target="nextCanvas"></canvas>
    </div>
    <dl class="keys side-keys">
        <div v-for="[keys, action] in KEYS" :key="action">
            <dt>
                <kbd v-for="key in keys" :key="key">{{ key }}</kbd>
            </dt>
            <dd>{{ action }}</dd>
        </div>
    </dl>
    <div class="stage" data-target="stage">
        <canvas id="game" data-target="gameCanvas"></canvas>
    </div>
    <div class="pad">
        <div class="pad-move">
            <button type="button" data-target="leftButton" aria-label="Move left">
                <svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg>
            </button>
            <button type="button" data-target="rightButton" aria-label="Move right">
                <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
            </button>
            <button type="button" data-target="downButton" aria-label="Move down">
                <svg viewBox="0 0 24 24"><path d="M5 9l7 7 7-7" /></svg>
            </button>
        </div>
        <div class="pad-turn">
            <button type="button" data-target="rotateButton" aria-label="Rotate">
                <svg viewBox="0 0 24 24">
                    <path d="M19 12a7 7 0 1 1-2.5-5.4M17 2v5h-5" />
                </svg>
            </button>
            <button type="button" data-target="dropButton" aria-label="Drop">
                <svg viewBox="0 0 24 24"><path d="M5 5l7 7 7-7M5 12l7 7 7-7" /></svg>
            </button>
        </div>
    </div>
    <div class="countdown" data-target="countdown" aria-hidden="true" hidden></div>
    <div class="overlay" data-target="overlay" role="dialog" aria-live="polite" hidden>
        <div class="tetris-logo"></div>

        <div class="screen" data-screen="start" hidden>
            <p class="best" data-target="startBest" hidden></p>
            <p class="best" data-target="startModes" hidden></p>
            <button type="button" class="primary" data-action="play">Play</button>
            <button type="button" class="secondary" data-action="modes">Game modes</button>
            <button type="button" class="secondary" data-action="settings">Settings</button>
            <dl class="touch-help">
                <div v-for="[gesture, action] in GESTURES" :key="action">
                    <dt>{{ gesture }}</dt>
                    <dd>{{ action }}</dd>
                </div>
            </dl>
            <dl class="keys menu-keys">
                <div v-for="[keys, action] in KEYS" :key="action">
                    <dt>
                        <kbd v-for="key in keys" :key="key">{{ key }}</kbd>
                    </dt>
                    <dd>{{ action }}</dd>
                </div>
            </dl>
        </div>

        <div class="screen" data-screen="paused" hidden>
            <h1>Paused</h1>
            <button type="button" class="primary" data-action="continue">Continue</button>
            <button type="button" class="secondary" data-action="restart">Restart</button>
            <button type="button" class="secondary" data-action="modes">Game modes</button>
            <button type="button" class="secondary" data-action="settings">Settings</button>
        </div>

        <div class="screen" data-screen="over" hidden>
            <h1 data-target="overTitle">Game over</h1>
            <p class="final-score" data-target="finalScore">0</p>
            <p>
                Lines <span data-target="finalLines">0</span> · Level
                <span data-target="finalLevel">1</span>
            </p>
            <p class="best" data-target="overBest" hidden></p>
            <button type="button" class="primary" data-action="play">Play again</button>
        </div>

        <div class="screen" data-screen="settings" hidden>
            <h1>Settings</h1>
            <button
                v-for="[name, label] in SETTINGS"
                :key="name"
                type="button"
                role="switch"
                class="switch"
                aria-checked="false"
                :data-setting="name"
            >
                {{ label }}
            </button>
            <button type="button" class="secondary" data-action="back">Back</button>
        </div>

        <div class="screen" data-screen="modes" hidden>
            <h1>Game modes</h1>
            <label v-for="[name, title, choices] in MODE_CHOICES" :key="name" class="switch">
                {{ title }}
                <select :data-choice="name">
                    <option v-for="[value, label] in choices" :key="value" :value="value">
                        {{ label }}
                    </option>
                </select>
            </label>
            <button
                v-for="[name, value, label, help] in MODE_SWITCHES"
                :key="name"
                type="button"
                role="switch"
                class="switch"
                aria-checked="false"
                :data-mode="name"
                :data-value="value"
            >
                <span
                    >{{ label }}<small>{{ help }}</small></span
                >
            </button>
            <button type="button" class="primary" data-action="startModes">Start new game</button>
            <button type="button" class="secondary" data-action="back">Back</button>
        </div>
    </div>
</template>
