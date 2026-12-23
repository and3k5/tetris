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
        <p class="scorelbl">Score <span id="score" data-target="score">0</span></p>
        <button
            type="button"
            class="round"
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
    <div class="overlay" data-target="overlay" role="dialog" aria-live="polite" hidden>
        <div class="tetris-logo"></div>
        <h1 data-target="overlayTitle"></h1>
        <p>Score <span data-target="overlayScore">0</span></p>
        <button type="button" class="primary" data-target="overlayAction"></button>
        <button type="button" class="secondary" data-target="padToggle"></button>
    </div>
</template>
