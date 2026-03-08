/**
 * PlaybackControls — play/pause, speed, step, scrub timeline.
 */
import React from "react";

const SPEEDS = [0.5, 1, 2, 4];

export default function PlaybackControls({
    isPlaying, play, pause,
    currentStep, totalSteps,
    seekTo, stepForward, stepBackward,
    playbackSpeed, setPlaybackSpeed,
}) {
    const hasData = totalSteps > 0;

    return (
        <div className="playback-controls">
            {/* Step / total */}
            <div className="step-badge">
                {hasData ? `Step ${currentStep + 1} / ${totalSteps}` : "No simulation loaded"}
            </div>

            {/* Buttons */}
            <div className="pb-buttons">
                <button className="pb-btn" onClick={stepBackward} disabled={!hasData || currentStep === 0} title="Step back">⏮</button>

                <button
                    className={`pb-btn pb-play ${isPlaying ? "active" : ""}`}
                    onClick={isPlaying ? pause : play}
                    disabled={!hasData}
                    title={isPlaying ? "Pause" : "Play"}
                >
                    {isPlaying ? "⏸" : "▶"}
                </button>

                <button className="pb-btn" onClick={stepForward} disabled={!hasData || currentStep >= totalSteps - 1} title="Step forward">⏭</button>
            </div>

            {/* Speed buttons */}
            <div className="pb-speeds">
                {SPEEDS.map(sp => (
                    <button
                        key={sp}
                        className={`pb-speed-btn ${playbackSpeed === sp ? "active" : ""}`}
                        onClick={() => setPlaybackSpeed(sp)}
                        disabled={!hasData}
                    >
                        {sp}×
                    </button>
                ))}
            </div>

            {/* Timeline scrubber */}
            <input
                type="range"
                className="timeline-slider"
                min={0}
                max={Math.max(0, totalSteps - 1)}
                value={currentStep}
                disabled={!hasData}
                onChange={e => seekTo(Number(e.target.value))}
                style={{ flex: 1 }}
            />
        </div>
    );
}
