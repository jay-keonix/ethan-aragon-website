
document.addEventListener("DOMContentLoaded", function () {


// Find the animated backgrounds on every page
const backgrounds = document.querySelectorAll(
    ".discography .background-decorations, " +
    ".latest-release .background-decorations, " +
    ".about .background-decorations, " +
    ".shows-page .background-decorations"
);


    // Respect the visitor's motion preferences
    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    // Random timing between shooting stars
    const minDelay = 1500;
    const maxDelay = 4000;

    // Maximum number appearing together
    const maxActiveStars = 2;

    let activeStars = 0;

    // Generate a random number
    function random(min, max) {
        return Math.random() * (max - min) + min;
    }


    // Find a background currently visible on screen
    function getVisibleBackground() {

        const visible = [];
        let totalVisibility = 0;

        backgrounds.forEach(function (background) {

            const rect = background.getBoundingClientRect();

            // Calculate how much of the section is visible
            const visibleTop = Math.max(0, rect.top);
            const visibleBottom = Math.min(
                window.innerHeight,
                rect.bottom
            );

            const visibleHeight = Math.max(
                0,
                visibleBottom - visibleTop
            );

            // Only include sections with enough visible space
            if (visibleHeight >= 120) {

                visible.push({
                    background: background,
                    rect: rect,
                    visibleTop: visibleTop,
                    visibleBottom: visibleBottom,
                    weight: visibleHeight
                });

                totalVisibility += visibleHeight;
            }
        });

        // No eligible background currently visible
        if (visible.length === 0) {
            return null;
        }

        // Favor sections occupying more screen space
        let choice = random(0, totalVisibility);

        for (const section of visible) {
            choice -= section.weight;

            if (choice <= 0) {
                return section;
            }
        }

        return visible[visible.length - 1];
    }


    // Create a shooting star
    function createShootingStar() {

        if (reducedMotion.matches || document.hidden) {
            return;
        }

        if (activeStars >= maxActiveStars) {
            return;
        }

        // Prefer a section that's actually on screen
        const selected = getVisibleBackground();

        if (!selected) {
            return;
        }

        const background = selected.background;
        const width = background.clientWidth;

        // Convert visible screen area into section coordinates
        const top = selected.visibleTop - selected.rect.top;
        const bottom = selected.visibleBottom - selected.rect.top;
        const visibleHeight = bottom - top;

        if (width < 200 || visibleHeight < 120) {
            return;
        }

        // Random shooting star distance
        const distanceX = Math.min(
            random(180, 320),
            width * 0.4
        );

        const distanceY = Math.min(
            distanceX * random(0.2, 0.4),
            visibleHeight * 0.35
        );

        // Random starting position within the visible area
        const startX = random(
            10,
            Math.max(11, width - distanceX - 15)
        );

        const startY = random(
            top + 10,
            Math.max(top + 11, bottom - distanceY - 15)
        );

        // Random movement speed
        const duration = random(500, 950);

        // Choose sharp or soft glowing style
        const style = Math.random() < 0.5 ? "sharp" : "soft";

        // Create the bright shooting star
        const star = document.createElement("span");

        star.className = "shooting-star-head " + style;

        background.appendChild(star);

        activeStars++;

        let startTime = null;
        let lastParticleTime = 0;


        // Animate the shooting star
        function animateStar(time) {

            // Stop when motion is disabled or tab is hidden
            if (reducedMotion.matches || document.hidden) {
                star.remove();
                activeStars--;
                return;
            }

            if (startTime === null) {
                startTime = time;
            }

            // Calculate how far the star has traveled
            const progress = Math.min(
                (time - startTime) / duration,
                1
            );

            const x = startX + distanceX * progress;
            const y = startY + distanceY * progress;

            star.style.left = x + "px";
            star.style.top = y + "px";


            // Create the fading pixel trail
            if (time - lastParticleTime > 18) {

                const pixel = document.createElement("span");

                pixel.className =
                    "shooting-star-pixel " + style;

                pixel.style.left =
                    (x + random(-3, 3)) + "px";

                pixel.style.top =
                    (y + random(-3, 3)) + "px";

                // Slightly different particle sizes
                const size = random(2, 5);

                pixel.style.width = size + "px";
                pixel.style.height = size + "px";

                // Random fade duration
                pixel.style.animationDuration =
                    random(400, 850) + "ms";

                background.appendChild(pixel);

                // Delete the pixel once it disappears
                pixel.addEventListener(
                    "animationend",
                    function () {
                        pixel.remove();
                    },
                    { once: true }
                );

                lastParticleTime = time;
            }


            // Continue animation or remove finished star
            if (progress < 1) {

                requestAnimationFrame(animateStar);

            } else {

                star.remove();
                activeStars--;

            }
        }

        requestAnimationFrame(animateStar);
    }


    // Schedule shooting stars at random intervals
    function scheduleNextStar() {

        const delay = random(minDelay, maxDelay);

        setTimeout(function () {

            createShootingStar();

            // Sometimes spawn a second star shortly afterward
            if (Math.random() < 0.2) {
                setTimeout(
                    createShootingStar,
                    random(300, 900)
                );
            }

            // Repeat with another random delay
            scheduleNextStar();

        }, delay);
    }


    // Start the shooting star system
    if (backgrounds.length > 0) {
        scheduleNextStar();
    }

});


/* Latest Release + Vinyl Music Player */

document.addEventListener("DOMContentLoaded", function () {

    // Get the audio player elements
    const audio = document.getElementById("latest-audio");
    const playButton = document.querySelector(".release-play-button");
    const playSymbol = document.querySelector(".release-play-symbol");
    const progressBar = document.querySelector(".release-seek");
    const currentTimeText = document.querySelector(".release-current-time");
    const durationText = document.querySelector(".release-duration");

    // Get the vinyl record
    const vinyl = document.getElementById("vinyl-stage");

    // Stop if the player doesn't exist
    if (!audio || !playButton || !vinyl) return;


    // Convert seconds into minutes:seconds
    function formatTime(seconds) {
        if (!Number.isFinite(seconds)) return "0:00";

        const minutes = Math.floor(seconds / 60);
        const remaining = Math.floor(seconds % 60);

        return minutes + ":" + String(remaining).padStart(2, "0");
    }


    // Play or pause when the button is clicked
    playButton.addEventListener("click", function () {

        // Reveal the vinyl on the first click
        vinyl.classList.add("is-revealed");

        // Keep it visible until the page refreshes
        vinyl.setAttribute("aria-hidden", "false");

        if (audio.paused) {
            audio.play().catch(function (error) {
                console.error("Audio playback failed:", error);
            });
        } else {
            audio.pause();
        }

    });


    // Update button and vinyl when playback changes
    function updatePlayback() {

        const playing = !audio.paused && !audio.ended;

        playSymbol.textContent = playing ? "❚❚" : "▶";

        playButton.setAttribute(
            "aria-label",
            playing ? "Pause song" : "Play song"
        );

        // Spin while playing, stop when paused
        vinyl.classList.toggle("is-playing", playing);
    }

    audio.addEventListener("play", updatePlayback);
    audio.addEventListener("pause", updatePlayback);
    audio.addEventListener("ended", updatePlayback);


    // Update song time and progress bar
    function updateProgress() {

        currentTimeText.textContent = formatTime(audio.currentTime);
        durationText.textContent = formatTime(audio.duration);

        if (Number.isFinite(audio.duration) && audio.duration > 0) {

            const progress = (audio.currentTime / audio.duration) * 100;

            progressBar.value = progress;
            progressBar.style.setProperty("--progress", progress + "%");
        }
    }

    audio.addEventListener("loadedmetadata", updateProgress);
    audio.addEventListener("timeupdate", updateProgress);
    audio.addEventListener("ended", updateProgress);


    // Allow the user to skip through the song
    progressBar.addEventListener("input", function () {

        if (Number.isFinite(audio.duration) && audio.duration > 0) {
            audio.currentTime = (progressBar.value / 100) * audio.duration;
            updateProgress();
        }

    });


    // Set the initial player appearance
    updatePlayback();
    updateProgress();

});


/*INTERACTIVE VINYL + FLICK MOMENTUM*/

document.addEventListener("DOMContentLoaded", function () {

    const vinyl = document.querySelector(".vinyl-record");

    if (!vinyl) return;

    let dragging = false;
    let lastAngle = 0;
    let lastMoveTime = 0;

    let rotation = 0;
    let velocity = 0;
    let animationFrame = null;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );


    // Find the mouse angle around the vinyl
    function getAngle(event) {

        const rect = vinyl.getBoundingClientRect();

        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        return Math.atan2(
            event.clientY - centerY,
            event.clientX - centerX
        ) * (180 / Math.PI);
    }


    // Stop any previous flick animation
    function stopMomentum() {

        cancelAnimationFrame(animationFrame);
        animationFrame = null;

        vinyl.classList.remove("is-flicking");
    }


    // Start dragging
    vinyl.addEventListener("pointerdown", function (event) {

        if (dragging || (event.pointerType === "mouse" && event.button !== 0)) {
            return;
        }

        stopMomentum();

        dragging = true;
        lastAngle = getAngle(event);
        lastMoveTime = performance.now();
        velocity = 0;

        vinyl.classList.add("is-dragging");
        vinyl.setPointerCapture(event.pointerId);
    });


    // Follow the mouse while dragging
    vinyl.addEventListener("pointermove", function (event) {

        if (!dragging) return;

        const currentAngle = getAngle(event);

        let difference = currentAngle - lastAngle;

        // Prevent jumps when crossing 360 degrees
        if (difference > 180) difference -= 360;
        if (difference < -180) difference += 360;

        // Rotate the record
        rotation += difference;
        vinyl.style.rotate = rotation + "deg";

        // Calculate how fast the mouse is moving
        const now = performance.now();
        const elapsed = Math.max(now - lastMoveTime, 1);

        const currentSpeed = difference / elapsed;

        // Smooth and limit the flick speed
        velocity = velocity * 0.35 + currentSpeed * 0.65;
        velocity = Math.max(-1.5, Math.min(1.5, velocity));

        lastAngle = currentAngle;
        lastMoveTime = now;
    });


    // Continue spinning after release
    function startMomentum() {

        vinyl.classList.add("is-flicking");

        let previousTime = null;

        function animate(time) {

            if (previousTime === null) {
                previousTime = time;
            }

            const elapsed = Math.min(time - previousTime, 32);
            previousTime = time;

            // Continue rotating in the flick direction
            rotation += velocity * elapsed;
            vinyl.style.rotate = rotation + "deg";

            // Gradually slow the vinyl down
            velocity *= Math.pow(0.94, elapsed / 16.67);

            // Stop when momentum is almost gone
            if (Math.abs(velocity) < 0.012) {

                stopMomentum();
                return;
            }

            animationFrame = requestAnimationFrame(animate);
        }

        animationFrame = requestAnimationFrame(animate);
    }


    // Release the vinyl
    function stopDragging(event) {

        if (!dragging) return;

        dragging = false;
        vinyl.classList.remove("is-dragging");

        // Only flick if the mouse was moving recently
        const recentlyMoved =
            performance.now() - lastMoveTime < 100;

        if (
            event.type !== "pointercancel" &&
            recentlyMoved &&
            Math.abs(velocity) > 0.08 &&
            !reducedMotion.matches
        ) {
            startMomentum();
        }
    }

    vinyl.addEventListener("pointerup", stopDragging);
    vinyl.addEventListener("pointercancel", stopDragging);

});


/* About - Expandable Biography */

document.addEventListener("DOMContentLoaded", function () {

    const button = document.querySelector(".read-more-button");
    const bioWindow = document.querySelector(".bio-window");
    const bioText = document.querySelector(".bio-text");
    const extraText = document.querySelector(".bio-extra");

    if (!button || !bioWindow || !bioText || !extraText) return;

    button.addEventListener("click", function () {

        // Check whether the extra text is currently hidden
        const opening = extraText.hidden;

        // Remember the current height
        const startHeight = bioWindow.offsetHeight;
        bioWindow.style.height = startHeight + "px";

        // Reveal or hide the additional text
        extraText.hidden = !opening;

        // Calculate the new paragraph height
        const endHeight = bioText.offsetHeight;

        // Animate the window to its new height
        requestAnimationFrame(function () {
            bioWindow.style.height = endHeight + "px";
        });

        // Update button text
        button.textContent = opening
            ? "READ LESS ↑"
            : "READ MORE ↓";

        button.setAttribute("aria-expanded", String(opening));

    });

    // Return to natural height after animation
    bioWindow.addEventListener("transitionend", function (event) {
        if (event.propertyName === "height") {
            bioWindow.style.height = "auto";
        }
    });

});

/* ==================================
   REAL AUDIO-REACTIVE WAVEFORM
   ================================== */

document.addEventListener("DOMContentLoaded", function () {

    const audio = document.getElementById("latest-audio");
    const playButton = document.querySelector(".release-play-button");
    const bars = document.querySelectorAll(".release-waveform span");

    if (!audio || !playButton || bars.length === 0) return;

    let audioContext;
    let analyser;
    let frequencyData;
    let animationFrame = null;


    // Connect the music to the audio analyzer
    function setupAnalyzer() {

        if (audioContext) return;

        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        audioContext = new AudioContextClass();

        analyser = audioContext.createAnalyser();

        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.7;

        const source = audioContext.createMediaElementSource(audio);

        // Analyze the sound and still send it to the speakers
        source.connect(analyser);
        analyser.connect(audioContext.destination);

        frequencyData = new Uint8Array(analyser.frequencyBinCount);
    }


    // Animate bars based on the actual music
    function updateWaveform() {

        if (audio.paused || audio.ended || !analyser) {
            animationFrame = null;
            return;
        }

        // Read the frequencies from Ethan's song
        analyser.getByteFrequencyData(frequencyData);

        const nyquist = audioContext.sampleRate / 2;

        bars.forEach(function (bar, index) {

            // Give each bar a different frequency range
            const startFrequency =
                70 * Math.pow(100, index / bars.length);

            const endFrequency =
                70 * Math.pow(100, (index + 1) / bars.length);

            const start = Math.max(
                1,
                Math.floor(startFrequency / nyquist * frequencyData.length)
            );

            const end = Math.min(
                frequencyData.length - 1,
                Math.ceil(endFrequency / nyquist * frequencyData.length)
            );

            // Calculate the average strength of this frequency range
            let total = 0;
            let count = 0;

            for (let i = start; i <= end; i++) {
                total += frequencyData[i];
                count++;
            }

            const intensity = (total / Math.max(count, 1)) / 255;

            // Convert audio strength into bar height
            const height = Math.min(
                1,
                Math.max(0.05, intensity * 0.8 )
            );

            bar.style.transform = `scaleY(${height})`;

        });

        animationFrame = requestAnimationFrame(updateWaveform);
    }


    // Start the visualizer
    function startWaveform() {

        if (!analyser || animationFrame !== null) return;

        animationFrame = requestAnimationFrame(updateWaveform);
    }


    // Flatten the bars when music stops
    function stopWaveform() {

        if (animationFrame !== null) {
            cancelAnimationFrame(animationFrame);
            animationFrame = null;
        }

        bars.forEach(function (bar) {
            bar.style.transform = "scaleY(0.05)";
        });
    }


    // Initialize audio analysis when the user clicks PLAY
    playButton.addEventListener("click", function () {

        try {
            setupAnalyzer();

            if (audioContext) {
                audioContext.resume().then(function () {
                    if (!audio.paused) startWaveform();
                });
            }
        } catch (error) {
            console.error("Waveform analyzer error:", error);
        }

    });


    // Respond to playback events
    audio.addEventListener("play", startWaveform);
    audio.addEventListener("playing", startWaveform);

    audio.addEventListener("pause", stopWaveform);
    audio.addEventListener("ended", stopWaveform);

});
