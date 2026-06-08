/* ==========================================================================
   PhonoCheck Application Controller Logic - Dual English & Thai Edition
   ========================================================================== */

// --- Global Application State ---
let studentName = "";
let rawWordList = [];
let wordPracticeData = [];
let demoModeActive = false;

// Audio recording states
let mediaRecorders = {};
let audioChunks = {};
let audioRecords = {}; // index -> blob url
let audioBlobs = {};   // index -> actual blob
let speechRecognitions = {};
let activeWordIndex = null; // tracking which card is currently recording

// Custom diagnostic tips database - Dual English & Thai
const PHONETIC_TIPS = {
    // Voiced vs Voiceless pairs
    's': {
        'z': {
            en: "Tip: 's' is voiceless (no throat vibration), while 'z' is voiced (feel your throat vibrate!). Both use the same tongue position.",
            th: "คำแนะนำ: เสียง 's' เป็นเสียงไม่ก้อง (ไม่มีการสั่นในคอ) ในขณะที่ 'z' เป็นเสียงก้อง (ลำคอสั่น!) ทั้งสองเสียงใช้ตำแหน่งลิ้นเดียวกัน"
        }
    },
    'z': {
        's': {
            en: "Tip: Keep your throat vibrating for 'z'! If it sounds like 's', you've lost the voice.",
            th: "คำแนะนำ: สั่นลำคออย่างต่อเนื่องสำหรับเสียง 'z'! ถ้าออกเสียงเหมือน 's' แสดงว่าคุณไม่ได้สั่นสายเสียงในลำคอ"
        }
    },
    'p': {
        'b': {
            en: "Tip: 'p' is voiceless. Release a sharp puff of air from your lips without vibrating your throat.",
            th: "คำแนะนำ: เสียง 'p' เป็นเสียงไม่ก้อง พ่นลมแรงและคมออกจากริมฝีปากโดยไม่ต้องสั่นลำคอ"
        }
    },
    'b': {
        'p': {
            en: "Tip: 'b' is voiced. Vibrate your throat as you open your lips. Avoid blowing out too much air.",
            th: "คำแนะนำ: เสียง 'b' เป็นเสียงก้อง สั่นลำคอขณะเปิดริมฝีปาก และหลีกเลี่ยงการพ่นลมออกมาแรงเกินไป"
        }
    },
    't': {
        'd': {
            en: "Tip: 't' is voiceless. Tap the tip of your tongue sharply behind your front teeth with a puff of air.",
            th: "คำแนะนำ: เสียง 't' เป็นเสียงไม่ก้อง แตะปลายลิ้นหลังปุ่มเหงือกฟันบนอย่างรวดเร็วพร้อมปล่อยลมคมๆ"
        }
    },
    'd': {
        't': {
            en: "Tip: 'd' is voiced. Press your tongue behind your teeth and vibrate your throat.",
            th: "คำแนะนำ: เสียง 'd' เป็นเสียงก้อง กดปลายลิ้นไว้ที่หลังปุ่มเหงือกฟันบนและสั่นลำคอขณะปล่อยเสียง"
        }
    },
    'k': {
        'g': {
            en: "Tip: 'k' is voiceless. Make a sharp clicking sound from the back of your throat with a quick breath.",
            th: "คำแนะนำ: เสียง 'k' เป็นเสียงไม่ก้อง ทำเสียงคลิกคมๆ จากโคนลิ้นส่วนลึกในลำคอพร้อมพ่นลมสั้นๆ"
        }
    },
    'g': {
        'k': {
            en: "Tip: 'g' is voiced. The sound comes from the back of your throat while vibrating your vocal cords.",
            th: "คำแนะนำ: เสียง 'g' เป็นเสียงก้อง ปล่อยเสียงออกมาจากส่วนลึกในลำคอโดยให้เกิดการสั่นสะเทือนของเส้นเสียง"
        }
    },
    'f': {
        'v': {
            en: "Tip: 'f' is voiceless. Rest your top teeth gently on your bottom lip and blow air smoothly.",
            th: "คำแนะนำ: เสียง 'f' เป็นเสียงไม่ก้อง วางฟันบนลงบนริมฝีปากล่างเบาๆ แล้วเป่าลมออกอย่างราบรื่น"
        }
    },
    'v': {
        'f': {
            en: "Tip: 'v' is voiced. Keep your top teeth on your bottom lip, but vibrate your throat to create a buzzing sound.",
            th: "คำแนะนำ: เสียง 'v' เป็นเสียงก้อง วางฟันบนลงบนริมฝีปากล่างเช่นเดียวกับเสียง 'f' แต่ต้องสั่นลำคอให้เกิดเสียงสั่นสะเทือน"
        }
    },
    
    // Other common consonant confusions
    'sh': {
        'ch': {
            en: "Tip: 'sh' is a smooth, continuous flow of air (like shushing). 'ch' is short, sharp, and starts with your tongue stopping the air.",
            th: "คำแนะนำ: เสียง 'sh' เป็นเสียงลมยาวต่อเนื่องอย่างราบรื่น (เหมือนเสียงชู่บอกให้เงียบ) ส่วนเสียง 'ch' เป็นเสียงสั้น คม และเริ่มต้นโดยใช้ลิ้นกักลมไว้ก่อนจะปล่อยออกมาทันที"
        }
    },
    'ch': {
        'sh': {
            en: "Tip: 'ch' requires a quick release of air! Avoid letting it drag out into a long 'sh' sound.",
            th: "คำแนะนำ: เสียง 'ch' ต้องปล่อยลมออกอย่างรวดเร็วและระเบิดออกสั้นๆ! หลีกเลี่ยงการปล่อยลมนานเกินไปจนกลายเป็นเสียง 'sh'"
        }
    },
    'th': {
        's': {
            en: "Tip: For 'th', place the tip of your tongue gently between your front teeth and blow. Don't hide your tongue behind your teeth!",
            th: "คำแนะนำ: สำหรับเสียง 'th' ให้วางปลายลิ้นไว้ระหว่างฟันหน้าบนและล่างเบาๆ แล้วเป่าลม อย่าซ่อนลิ้นไว้หลังฟันแบบเสียง 's'!"
        },
        'f': {
            en: "Tip: For 'th', use your tongue between your teeth. Don't touch your teeth to your bottom lip like you do for 'f'.",
            th: "คำแนะนำ: สำหรับเสียง 'th' ให้ใช้ลิ้นแตะที่ขอบฟันหน้า อย่าใช้ฟันบนแตะริมฝีปากล่างแบบเสียง 'f'"
        }
    },
    'l': {
        'r': {
            en: "Tip: For 'l', press the flat front of your tongue firmly against the roof of your mouth. For 'r', curl your tongue back without touching the roof.",
            th: "คำแนะนำ: สำหรับเสียง 'l' ให้กดปลายลิ้นด้านหน้าลงบนเพดานปากหลังฟันบนอย่างมั่นคง สำหรับเสียง 'r' ให้ห่อลิ้นไปด้านหลังโดยไม่ให้แตะเพดานปาก"
        }
    },
    'r': {
        'l': {
            en: "Tip: For 'r', pull your tongue back and shape your lips like a small 'O'. Do not let your tongue touch the roof of your mouth.",
            th: "คำแนะนำ: สำหรับเสียง 'r' ให้ดึงลิ้นกลับไปด้านหลังและทำรูปปากกลมตัว 'O' เล็กน้อย ห้ามให้ลิ้นแตะเพดานปากโดยเด็ดขาด"
        }
    },
    'm': {
        'n': {
            en: "Tip: Keep your lips tightly closed for 'm' to let the sound resonate through your nose.",
            th: "คำแนะนำ: เม้มริมฝีปากให้สนิทสำหรับเสียง 'm' เพื่อให้เสียงก้องออกทางจมูกอย่างสมบูรณ์"
        }
    },
    'n': {
        'm': {
            en: "Tip: For 'n', open your lips and touch the front of your tongue behind your front teeth.",
            th: "คำแนะนำ: สำหรับเสียง 'n' ให้เปิดริมฝีปากเล็กน้อยและใช้ปลายลิ้นแตะปุ่มเหงือกหลังฟันบนเพื่อกักลมให้ออกจมูก"
        }
    },
    'w': {
        'v': {
            en: "Tip: Round your lips like a circle for 'w'. Do not let your top teeth touch your bottom lip.",
            th: "คำแนะนำ: ห่อริมฝีปากกลมเหมือนรูปวงกลมสำหรับเสียง 'w' ห้ามให้ฟันบนลงมาแตะริมฝีปากล่าง"
        }
    }
};

// CVC Word List Presets
const PRESET_LISTS = [
    {
        name: "Short Vowels (CVC)",
        words: "cat, dog, ship, hen, run, pig, hop, tub, map, bag"
    },
    {
        name: "Beginning Blends (CCVC)",
        words: "frog, glad, skin, flat, step, trap, stop, plug, swim, brush"
    },
    {
        name: "Ending Blends/Digraphs (CVCC)",
        words: "rich, fish, bath, song, duck, pink, mask, belt, tent, hand"
    },
    {
        name: "Challenge Words",
        words: "think, shell, crash, chunk, clock, fresh, chest, trust, shrink, spring"
    }
];

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    populatePresets();
    setupSpeechRecognitionFallback();
});

// Populate CVC preset badges in the UI
function populatePresets() {
    const container = document.getElementById('presets-box');
    PRESET_LISTS.forEach((preset, idx) => {
        const badge = document.createElement('button');
        badge.type = "button";
        badge.className = "preset-badge";
        badge.innerText = preset.name;
        badge.onclick = () => {
            document.querySelectorAll('.preset-badge').forEach(b => b.classList.remove('active'));
            badge.classList.add('active');
            document.getElementById('practice-words').value = preset.words;
        };
        
        // Select first preset by default
        if (idx === 0) {
            badge.classList.add('active');
            document.getElementById('practice-words').value = preset.words;
        }
        
        container.appendChild(badge);
    });
}

// Fallback warning for browsers without SpeechRecognition
function setupSpeechRecognitionFallback() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        console.warn("Speech Recognition API is not supported in this browser.");
        showToast("Speech recognition is limited in this browser. We recommend Chrome or Edge.", "error");
    }
}

// --- Navigation / Screen Management ---
function switchScreen(screenId) {
    document.querySelectorAll('.app-screen').forEach(screen => {
        screen.classList.remove('active');
        setTimeout(() => {
            if (screen.id !== screenId) screen.style.display = 'none';
        }, 300);
    });
    
    const targetScreen = document.getElementById(screenId);
    targetScreen.style.display = 'block';
    setTimeout(() => {
        targetScreen.classList.add('active');
    }, 50);
}

// Toast notification controller
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastText = document.getElementById('toast-text');
    
    // Set icon and class
    toast.className = `toast-msg show ${type}`;
    const icon = toast.querySelector('i');
    if (type === 'success') {
        icon.className = 'fa-solid fa-circle-check';
    } else if (type === 'error') {
        icon.className = 'fa-solid fa-circle-xmark';
    } else {
        icon.className = 'fa-solid fa-circle-info';
    }
    
    toastText.innerText = message;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}

// --- Setup Screen Action ---
function startPractice() {
    const nameInput = document.getElementById('student-name').value.trim();
    const wordsInput = document.getElementById('practice-words').value.trim();
    
    if (!nameInput) {
        showToast("Please enter your name.", "error");
        return;
    }
    if (!wordsInput) {
        showToast("Please enter or select some words.", "error");
        return;
    }
    
    studentName = nameInput;
    demoModeActive = document.getElementById('demo-mode').checked;
    
    // Parse words: split by comma or spaces, filter out empty, format properly
    rawWordList = wordsInput.split(/[\s,]+/)
        .map(w => w.replace(/[^a-zA-Z]/g, '').toLowerCase().trim())
        .filter(w => w.length > 0);
        
    if (rawWordList.length === 0) {
        showToast("Please enter valid alphabetical words.", "error");
        return;
    }
    
    // Build word practice data structure
    wordPracticeData = rawWordList.map((word) => {
        return {
            original: word,
            segments: segmentWordPhonetically(word),
            score: null,
            heard: "",
            feedback: null,
            pass: null
        };
    });
    
    // Update display states
    document.getElementById('display-student-name').innerText = studentName;
    document.getElementById('report-name').innerText = studentName;
    
    // Build practice grid cards
    renderPracticeCards();
    
    // Switch to practice dashboard
    switchScreen('screen-practice');
    showToast(`Session loaded with ${wordPracticeData.length} words!`, 'success');
}

// Confirm Reset Session
function confirmReset() {
    if (confirm("Are you sure you want to exit? Your current scores and recordings will be lost. / คุณแน่ใจหรือไม่ว่าต้องการออกจากหน้านี้? คะแนนและเสียงที่บันทึกไว้จะหายไป")) {
        // Reset state variables
        studentName = "";
        rawWordList = [];
        wordPracticeData = [];
        mediaRecorders = {};
        audioChunks = {};
        audioRecords = {};
        audioBlobs = {};
        speechRecognitions = {};
        activeWordIndex = null;
        demoModeActive = false;
        
        // Reset checkbox UI
        document.getElementById('demo-mode').checked = false;
        
        // Reset summary button
        document.getElementById('btn-show-summary').disabled = true;
        
        // Go back to setup screen
        switchScreen('screen-setup');
    }
}

// --- Phonetic Breakdown Engine ---
/**
 * Splits a single-syllable word into Onset (Beginning Consonants), 
 * Nucleus (Vowel Sound), and Coda (Ending Consonants).
 */
function segmentWordPhonetically(word) {
    word = word.toLowerCase().trim();
    
    // Complex vowel pairings in English
    const vowelPattern = /[aeiouy]+[aeiouw]*/g;
    const match = vowelPattern.exec(word);
    
    if (!match) {
        // Fallback if no vowels found
        return { onset: word, nucleus: '', coda: '' };
    }
    
    const vowelIndex = match.index;
    const vowelLength = match[0].length;
    
    const onset = word.substring(0, vowelIndex);
    const nucleus = word.substring(vowelIndex, vowelIndex + vowelLength);
    const coda = word.substring(vowelIndex + vowelLength);
    
    return { onset, nucleus, coda };
}

// --- TTS Audio Player (Unlimited play example) ---
function playExampleSound(word, btn) {
    if (!('speechSynthesis' in window)) {
        showToast("Text-to-speech not supported in this browser.", "error");
        return;
    }
    
    // Cancel any current utterances
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'en-US';
    utterance.rate = 0.85; // Slightly slower for crisp clear sound
    utterance.pitch = 1.0;
    
    // Pulse animation during speech
    const icon = btn.querySelector('i');
    utterance.onstart = () => {
        icon.className = 'fa-solid fa-volume-high fa-beat';
        btn.classList.add('playing');
    };
    
    utterance.onend = () => {
        icon.className = 'fa-solid fa-volume-high';
        btn.classList.remove('playing');
    };
    
    utterance.onerror = () => {
        icon.className = 'fa-solid fa-volume-high';
        btn.classList.remove('playing');
    };
    
    window.speechSynthesis.speak(utterance);
}

// --- Practice Grid Renderer ---
function renderPracticeCards() {
    const grid = document.getElementById('practice-words-grid');
    grid.innerHTML = ""; // Clear existing grid
    
    wordPracticeData.forEach((item, index) => {
        const card = document.createElement('div');
        card.className = "word-card";
        card.id = `card-${index}`;
        
        card.innerHTML = `
            <div class="word-header">
                <div>
                    <div class="word-spelling">${item.original}</div>
                    <div class="syllable-guide">
                        <span class="syllable-part onset" title="Beginning Consonant(s) / พยัญชนะต้น">${item.segments.onset || 'None'}</span>
                        <span class="syllable-part nucleus" title="Vowel Sound / เสียงสระ">${item.segments.nucleus}</span>
                        <span class="syllable-part coda" title="Ending Consonant(s) / ตัวสะกด">${item.segments.coda || 'None'}</span>
                    </div>
                </div>
                <!-- Score Indicator Badge -->
                <div id="card-score-badge-${index}"></div>
            </div>
            
            <!-- Controls Dashboard -->
            <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem;">
                <div class="word-controls">
                    <!-- TTS Example button -->
                    <button class="word-btn play-btn" onclick="playExampleSound('${item.original}', this)" title="Listen to example sound">
                        <i class="fa-solid fa-volume-high"></i>
                    </button>
                    
                    <!-- Record & Analyze Pronunciation button -->
                    <button class="word-btn record-btn" id="record-btn-${index}" onclick="toggleRecordSession(${index})" title="Record & Analyze your voice">
                        <i class="fa-solid fa-microphone"></i>
                    </button>
                    
                    <!-- Listen Back button -->
                    <button class="word-btn listen-btn" id="listen-btn-${index}" onclick="playBackRecording(${index}, this)" disabled title="Listen to your voice recording">
                        <i class="fa-solid fa-circle-play"></i>
                    </button>
                </div>
                
                <!-- Live micro recording visualizer -->
                <div class="wave-visualizer" id="wave-${index}">
                    <div class="wave-bar"></div>
                    <div class="wave-bar"></div>
                    <div class="wave-bar"></div>
                    <div class="wave-bar"></div>
                    <div class="wave-bar"></div>
                </div>
            </div>
            
            <!-- Feedback diagnostics box -->
            <div class="word-feedback-section" id="feedback-sec-${index}">
                <!-- Will be dynamically filled when graded -->
            </div>
        `;
        
        grid.appendChild(card);
    });
}

// --- Voice Recording & Live Speech Recognition ---
function toggleRecordSession(index) {
    if (activeWordIndex !== null && activeWordIndex !== index) {
        showToast("Please stop the active recording first before practicing another word.", "error");
        return;
    }
    
    const recordBtn = document.getElementById(`record-btn-${index}`);
    const isRecording = recordBtn.classList.contains('recording');
    
    if (!isRecording) {
        startVoiceRecording(index);
    } else {
        stopVoiceRecording(index);
    }
}

function startVoiceRecording(index) {
    navigator.mediaDevices.getUserMedia({ audio: true })
        .then(stream => {
            activeWordIndex = index;
            audioChunks[index] = [];
            
            // Set UI recording states
            const recordBtn = document.getElementById(`record-btn-${index}`);
            recordBtn.classList.add('recording');
            recordBtn.querySelector('i').className = 'fa-solid fa-square';
            
            const wave = document.getElementById(`wave-${index}`);
            wave.classList.add('active');
            
            // Clear prior results UI
            const feedbackSec = document.getElementById(`feedback-sec-${index}`);
            feedbackSec.classList.remove('active');
            
            // 1. Initialize MediaRecorder for offline audio listening back
            const options = { mimeType: 'audio/webm' };
            let recorder;
            try {
                recorder = new MediaRecorder(stream, options);
            } catch (e) {
                recorder = new MediaRecorder(stream); // Fallback for browsers not supporting webm
            }
            
            mediaRecorders[index] = recorder;
            
            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunks[index].push(event.data);
                }
            };
            
            recorder.onstop = () => {
                // Compile the audio chunk blobs
                const audioBlob = new Blob(audioChunks[index], { type: 'audio/webm' });
                audioBlobs[index] = audioBlob;
                
                if (audioRecords[index]) {
                    URL.revokeObjectURL(audioRecords[index]);
                }
                
                audioRecords[index] = URL.createObjectURL(audioBlob);
                
                // Enable listen back button
                const listenBtn = document.getElementById(`listen-btn-${index}`);
                listenBtn.disabled = false;
                listenBtn.querySelector('i').className = 'fa-solid fa-circle-play';
                
                // Shut down microphone inputs
                stream.getTracks().forEach(track => track.stop());
            };
            
            // Start recording
            recorder.start();
            
            // 2. Initialize browser real-time SpeechRecognition (if demo mode is not active)
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SpeechRecognition && !demoModeActive) {
                const recognition = new SpeechRecognition();
                recognition.lang = 'en-US';
                recognition.continuous = false;
                recognition.interimResults = false;
                recognition.maxAlternatives = 1;
                
                speechRecognitions[index] = recognition;
                
                recognition.onresult = (event) => {
                    const spokenText = event.results[0][0].transcript;
                    console.log(`Speech Recognition recognized: "${spokenText}"`);
                    gradePronunciation(index, spokenText);
                };
                
                recognition.onerror = (event) => {
                    console.error("Speech Recognition Error:", event.error);
                    if (event.error === 'no-speech') {
                        gradePronunciation(index, ""); // no speech caught
                    } else {
                        // General fallback
                        gradePronunciation(index, "");
                    }
                };
                
                recognition.onend = () => {
                    // Ensure recording has stopped if speech recognition completes first
                    if (activeWordIndex === index && mediaRecorders[index] && mediaRecorders[index].state === 'recording') {
                        stopVoiceRecording(index);
                    }
                };
                
                recognition.start();
            } else {
                // Browser fallback simulation if API missing
                speechRecognitions[index] = null;
            }
            
            showToast("Listening... Speak clearly! / กำลังฟัง... ออกเสียงให้ชัดเจนนะ!", "info");
        })
        .catch(err => {
            console.error("Error accessing microphone:", err);
            showToast("Microphone access denied. Please enable mic permissions. / ไมโครโฟนถูกปฏิเสธการเข้าถึง กรุณาอนุญาตสิทธิ์ไมโครโฟน", "error");
        });
}

function stopVoiceRecording(index) {
    activeWordIndex = null;
    
    // Reset UI states
    const recordBtn = document.getElementById(`record-btn-${index}`);
    recordBtn.classList.remove('recording');
    recordBtn.querySelector('i').className = 'fa-solid fa-microphone';
    
    const wave = document.getElementById(`wave-${index}`);
    wave.classList.remove('active');
    
    // Stop local MediaRecorder
    if (mediaRecorders[index] && mediaRecorders[index].state === 'recording') {
        mediaRecorders[index].stop();
    }
    
    // Stop speech recognition if still listening
    if (speechRecognitions[index]) {
        try {
            speechRecognitions[index].stop();
        } catch (e) {
            // Already stopped
        }
    } else {
        // Simulator Fallback if speech recognition is not supported in browser
        simulateGrading(index);
    }
}

// Playback user recording
function playBackRecording(index, btn) {
    if (!audioRecords[index]) return;
    
    const audio = new Audio(audioRecords[index]);
    const icon = btn.querySelector('i');
    
    icon.className = 'fa-solid fa-circle-pause fa-spin';
    btn.classList.add('playing');
    
    audio.onended = () => {
        icon.className = 'fa-solid fa-circle-play';
        btn.classList.remove('playing');
    };
    
    audio.play();
}

// --- Browser Speech Recognition Simulator (Fallback Mode) ---
function simulateGrading(index) {
    showToast("Analyzing voice recording... / กำลังวิเคราะห์เสียงบันทึก...", "info");
    
    setTimeout(() => {
        const target = wordPracticeData[index].original;
        // Simulates realistic pronunciations for educational testing
        // Mix of perfect, slight variations, and completely wrong
        const simulations = [
            target, // Exact match
            target, // Exact match (higher probability for passes)
            target,
            target.substring(0, target.length - 1) + 'd', // Ending consonant change
            'b' + target.substring(1), // Beginning consonant change
            target.replace(/[aeiou]/, 'o'), // Vowel shift
            "completely_off"
        ];
        
        const randomSpoken = simulations[Math.floor(Math.random() * simulations.length)];
        let finalSpoken = randomSpoken;
        if (randomSpoken === "completely_off") {
            finalSpoken = "something else";
        }
        
        gradePronunciation(index, finalSpoken);
    }, 1500);
}

/**
 * Analyzes an audio blob to determine if it is silent (below threshold).
 * Returns a promise resolving to true (is silent) or false (has sound).
 */
function checkAudioBlobSilence(blob) {
    return new Promise((resolve) => {
        if (!blob) {
            resolve(true); // Treat as silent if no audio blob exists
            return;
        }
        
        const fileReader = new FileReader();
        fileReader.onload = function() {
            const arrayBuffer = this.result;
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) {
                resolve(false); // If audio context not supported, assume not silent
                return;
            }
            
            const audioCtx = new AudioContextClass();
            audioCtx.decodeAudioData(arrayBuffer, (audioBuffer) => {
                const channelData = audioBuffer.getChannelData(0);
                let peak = 0;
                for (let i = 0; i < channelData.length; i++) {
                    const val = Math.abs(channelData[i]);
                    if (val > peak) {
                        peak = val;
                    }
                }
                
                console.log(`Audio peak amplitude: ${peak}`);
                // Threshold of 0.04 (approx -28dBFS) for silence detection
                const silenceThreshold = 0.04;
                resolve(peak < silenceThreshold);
            }, (err) => {
                console.error("Audio decode error:", err);
                resolve(false);
            });
        };
        
        fileReader.onerror = () => {
            resolve(false);
        };
        
        fileReader.readAsArrayBuffer(blob);
    });
}

// --- Phonetic Evaluation Logic ---
function gradePronunciation(index, spokenText) {
    const targetItem = wordPracticeData[index];
    const targetWord = targetItem.original;
    const blob = audioBlobs[index];
    
    checkAudioBlobSilence(blob).then(isSilent => {
        if (isSilent) {
            spokenText = "";
        }
        
        // Sanitizing spoken text
        let spokenClean = spokenText.toLowerCase().trim().replace(/[^a-zA-Z]/g, '');
        targetItem.heard = spokenText || "(silent/unrecognized)";
        
        const targetParts = targetItem.segments;
        const spokenParts = segmentWordPhonetically(spokenClean);
        
        let onsetScore = 0;
        let nucleusScore = 0;
        let codaScore = 0;
        
        let onsetFeedback = null;
        let nucleusFeedback = null;
        let codaFeedback = null;
        
        let onsetMatch = false;
        let nucleusMatch = false;
        let codaMatch = false;
        
        let diagnosticsList = [];
        
        // If nothing was spoken / microphone caught nothing
        if (!spokenClean) {
            targetItem.score = 0;
            targetItem.pass = false;
            targetItem.feedback = {
                en: "No speech detected. Please check your mic, press record, and speak clearly!",
                th: "ไม่พบเสียงพูดของคุณ กรุณาตรวจสอบไมโครโฟน กดปุ่มบันทึกเสียง แล้วพูดอีกครั้งให้เสียงดังฟังชัด!"
            };
            
            // Build mock empty diagnostics
            targetItem.diagnostics = [
                { segment: 'Beginning Consonant', class: 'onset', expected: targetParts.onset || 'none', heard: '(none)', match: false, tip: { en: "Try again.", th: "กรุณาลองใหม่อีกครั้ง" } },
                { segment: 'Vowel Sound', class: 'nucleus', expected: targetParts.nucleus, heard: '(none)', match: false, tip: { en: "Try again.", th: "กรุณาลองใหม่อีกครั้ง" } },
                { segment: 'Ending Consonant', class: 'coda', expected: targetParts.coda || 'none', heard: '(none)', match: false, tip: { en: "Try again.", th: "กรุณาลองใหม่อีกครั้ง" } }
            ];
            
            renderFeedbackCard(index);
            checkSessionProgress();
            showToast("Speech not detected. Try again! / ตรวจไม่พบเสียงของคุณ กรุณาลองใหม่!", "error");
            return;
        }
        
        // Perfect match optimization
        if (spokenClean === targetWord) {
            targetItem.score = 10;
            targetItem.pass = true;
            targetItem.feedback = {
                en: "Flawless! Excellent pronunciation of all sounds.",
                th: "ยอดเยี่ยมไม่มีที่ติ! คุณออกเสียงได้สมบูรณ์แบบทั้งพยัญชนะต้น สระ และตัวสะกดท้าย"
            };
            
            diagnosticsList = [
                { 
                    segment: 'Beginning Consonant', 
                    class: 'onset',
                    expected: targetParts.onset || 'none', 
                    heard: targetParts.onset || 'none', 
                    match: true, 
                    tip: { en: "Perfect beginning sound!", th: "เสียงพยัญชนะต้นสมบูรณ์แบบมาก!" } 
                },
                { 
                    segment: 'Vowel Sound', 
                    class: 'nucleus',
                    expected: targetParts.nucleus, 
                    heard: targetParts.nucleus, 
                    match: true, 
                    tip: { en: "Perfect vowel sound!", th: "เสียงสระสมบูรณ์แบบมาก!" } 
                },
                { 
                    segment: 'Ending Consonant', 
                    class: 'coda',
                    expected: targetParts.coda || 'none', 
                    heard: targetParts.coda || 'none', 
                    match: true, 
                    tip: { en: "Perfect ending sound!", th: "เสียงตัวสะกดท้ายสมบูรณ์แบบมาก!" } 
                }
            ];
            
            targetItem.diagnostics = diagnosticsList;
            renderFeedbackCard(index);
            checkSessionProgress();
            showToast(`"${targetWord}" - Perfect 10/10!`, "success");
            return;
        }
        
        // --- 1. Evaluate Onset (Beginning Consonants) ---
        if (targetParts.onset === spokenParts.onset) {
            onsetScore = 3.0;
            onsetMatch = true;
            onsetFeedback = {
                en: "Perfect beginning sound!",
                th: "เสียงพยัญชนะต้นสมบูรณ์แบบ!"
            };
        } else {
            // Look up tip based on substitution
            const tipText = getPhoneticTip(targetParts.onset, spokenParts.onset);
            onsetScore = isPhoneticallySimilar(targetParts.onset, spokenParts.onset) ? 1.5 : 0.0;
            
            onsetFeedback = tipText || {
                en: `Heard '${spokenParts.onset || 'none'}' instead of '${targetParts.onset || 'none'}'.`,
                th: `ได้ยินเสียงพยัญชนะต้นเป็น '${spokenParts.onset || 'ไม่มี'}' แทนที่ของ '${targetParts.onset || 'ไม่มี'}'`
            };
        }
        
        // --- 2. Evaluate Nucleus (Vowel Sound) ---
        if (targetParts.nucleus === spokenParts.nucleus) {
            nucleusScore = 4.0;
            nucleusMatch = true;
            nucleusFeedback = {
                en: "Perfect vowel sound!",
                th: "เสียงสระสมบูรณ์แบบ!"
            };
        } else {
            const isSimilarVowel = isVowelSimilar(targetParts.nucleus, spokenParts.nucleus);
            nucleusScore = isSimilarVowel ? 2.0 : 0.0;
            
            nucleusFeedback = isSimilarVowel 
                ? {
                    en: `Close vowel, but heard '${spokenParts.nucleus}' instead of '${targetParts.nucleus}'. Keep mouth shape steady.`,
                    th: `เสียงสระใกล้เคียงกัน แต่ได้ยินเสียงเป็น '${spokenParts.nucleus}' แทนสระ '${targetParts.nucleus}' ล็อครูปปากให้นิ่งขึ้นขณะเปล่งเสียง`
                  }
                : {
                    en: `Heard vowel '${spokenParts.nucleus || 'none'}' instead of '${targetParts.nucleus}'. Open your mouth and focus on the vowel.`,
                    th: `ได้ยินสระเสียง '${spokenParts.nucleus || 'ไม่มี'}' แทนสระ '${targetParts.nucleus}' เปิดช่องปากกว้างขึ้นและมุ่งเน้นไปที่สระเป้าหมาย`
                  };
        }
        
        // --- 3. Evaluate Coda (Ending Consonants) ---
        if (targetParts.coda === spokenParts.coda) {
            codaScore = 3.0;
            codaMatch = true;
            codaFeedback = {
                en: "Perfect ending sound!",
                th: "เสียงตัวสะกดท้ายสมบูรณ์แบบ!"
            };
        } else {
            const tipText = getPhoneticTip(targetParts.coda, spokenParts.coda);
            codaScore = isPhoneticallySimilar(targetParts.coda, spokenParts.coda) ? 1.5 : 0.0;
            
            codaFeedback = tipText || {
                en: `Heard '${spokenParts.coda || 'none'}' instead of '${targetParts.coda || 'none'}'.`,
                th: `ได้ยินเสียงตัวสะกดท้ายเป็น '${spokenParts.coda || 'ไม่มี'}' แทนที่ของ '${targetParts.coda || 'ไม่มี'}'`
            };
        }
        
        // Total raw grading (0 - 10 scale)
        let finalScore = Math.round(onsetScore + nucleusScore + codaScore);
        
        // If they got all three parts wrong (no match at all), force score to 0
        if (!onsetMatch && !nucleusMatch && !codaMatch) {
            finalScore = 0;
        } else {
            if (finalScore < 1) finalScore = 1;
            if (finalScore > 9) finalScore = 9;
        }
        
        targetItem.score = finalScore;
        targetItem.pass = finalScore >= 6;
        
        // Dynamic customized textual overview
        if (targetItem.pass) {
            targetItem.feedback = {
                en: "Good job! You passed, but there is minor room for improvement.",
                th: "ทำได้ดีมาก! ผ่านเกณฑ์แล้ว แต่ยังมีจุดเล็กๆ น้อยๆ ที่ปรับปรุงให้ดีขึ้นได้อีกนะ"
            };
        } else {
            targetItem.feedback = {
                en: "Keep practicing! Listen to the example sound and focus on the highlighted errors.",
                th: "พยายามฝึกฝนต่อไป! ฟังเสียงตัวอย่างและมุ่งเน้นไปยังพยัญชนะหรือสระที่ถูกไฮไลท์สีแดงไว้"
            };
        }
        
        // Build diagnostic objects
        diagnosticsList = [
            { 
                segment: 'Beginning Consonant', 
                class: 'onset',
                expected: targetParts.onset || 'none', 
                heard: spokenParts.onset || 'none', 
                match: onsetMatch, 
                tip: onsetFeedback 
            },
            { 
                segment: 'Vowel Sound', 
                class: 'nucleus',
                expected: targetParts.nucleus, 
                heard: spokenParts.nucleus || 'none', 
                match: nucleusMatch, 
                tip: nucleusFeedback 
            },
            { 
                segment: 'Ending Consonant', 
                class: 'coda',
                expected: targetParts.coda || 'none', 
                heard: spokenParts.coda || 'none', 
                match: codaMatch, 
                tip: codaFeedback 
            }
        ];
        
        targetItem.diagnostics = diagnosticsList;
        
        // Update UIs
        renderFeedbackCard(index);
        checkSessionProgress();
        
        if (targetItem.pass) {
            showToast(`"${targetWord}" - Passed (${finalScore}/10)`, "success");
        } else {
            showToast(`"${targetWord}" - Failed (${finalScore}/10)`, "error");
        }
    });
}

// Phonetic utility: check voicing/similar substitutions
function isPhoneticallySimilar(a, b) {
    if (!a || !b) return false;
    const soundA = a.toLowerCase();
    const soundB = b.toLowerCase();
    
    const similarPairs = [
        ['s', 'z'], ['p', 'b'], ['t', 'd'], ['k', 'g'], ['f', 'v'],
        ['sh', 'ch'], ['m', 'n'], ['w', 'v'], ['t', 'th'], ['d', 'th']
    ];
    
    return similarPairs.some(pair => 
        (pair[0] === soundA && pair[1] === soundB) || 
        (pair[0] === soundB && pair[1] === soundA)
    );
}

// Phonetic utility: check vowel height similarity
function isVowelSimilar(a, b) {
    if (!a || !b) return false;
    const vA = a.toLowerCase();
    const vB = b.toLowerCase();
    
    const vowelFamilies = [
        ['a', 'e', 'ae'],
        ['i', 'e', 'ee', 'ea'],
        ['o', 'u', 'oo', 'ou', 'ow'],
        ['a', 'o', 'ai', 'ay']
    ];
    
    return vowelFamilies.some(family => family.includes(vA) && family.includes(vB));
}

// Look up personalized spelling alerts
function getPhoneticTip(expected, heard) {
    if (!expected || !heard) return null;
    const exp = expected.toLowerCase();
    const hrd = heard.toLowerCase();
    
    if (PHONETIC_TIPS[exp] && PHONETIC_TIPS[exp][hrd]) {
        return PHONETIC_TIPS[exp][hrd];
    }
    
    return null;
}

// Renders the details dynamically in the Word Card
function renderFeedbackCard(index) {
    const item = wordPracticeData[index];
    const card = document.getElementById(`card-${index}`);
    const scoreBadgeContainer = document.getElementById(`card-score-badge-${index}`);
    const feedbackSec = document.getElementById(`feedback-sec-${index}`);
    
    // 1. Add completed border class to card
    card.classList.add('completed');
    
    // 2. Set Score badge
    const badgeClass = item.pass ? 'pass' : 'fail';
    const badgeText = item.pass ? 'PASS' : 'FAIL';
    
    scoreBadgeContainer.innerHTML = `
        <div style="text-align: right;">
            <span class="status-label ${badgeClass}">${badgeText}</span>
            <div class="score-badge" style="margin-top: 0.35rem;">
                <span style="color: ${item.pass ? 'var(--success)' : 'var(--danger)'};">${item.score}</span><span>/10</span>
            </div>
        </div>
    `;
    
    // 3. Build diagnostic breakdowns
    let diagnosticsHtml = "";
    item.diagnostics.forEach(diag => {
        const textClass = diag.match ? 'match' : 'mismatch';
        const heardDisplay = diag.match ? diag.expected : diag.heard;
        const icon = diag.match 
            ? '<i class="fa-solid fa-circle-check" style="color: var(--success);"></i>'
            : '<i class="fa-solid fa-circle-xmark" style="color: var(--danger);"></i>';
            
        // Handle dual language rendering for segment tips
        const tipEn = typeof diag.tip === 'object' ? diag.tip.en : diag.tip;
        const tipTh = typeof diag.tip === 'object' ? diag.tip.th : '';
        const tipDisplayHtml = tipTh 
            ? `<div style="margin-bottom: 2px;">🇬🇧 ${tipEn}</div><div style="color: #60a5fa;">🇹🇭 ${tipTh}</div>` 
            : tipEn;
            
        // Translate segment title
        let titleTh = "";
        if (diag.segment === "Beginning Consonant") titleTh = "พยัญชนะต้น";
        else if (diag.segment === "Vowel Sound") titleTh = "เสียงสระ";
        else if (diag.segment === "Ending Consonant") titleTh = "ตัวสะกดท้าย";
        
        diagnosticsHtml += `
            <div class="phoneme-row ${diag.class}">
                <div class="phoneme-name" style="line-height: 1.35;">
                    <div>${diag.segment}</div>
                    <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: normal;">${titleTh}</div>
                </div>
                <div class="phoneme-comparison">
                    <span class="ph-text expected">${diag.expected}</span>
                    <span class="ph-arrow"><i class="fa-solid fa-arrow-right"></i></span>
                    <span class="ph-text heard ${textClass}">${heardDisplay}</span>
                    ${icon}
                </div>
                <div class="phoneme-tip" style="line-height: 1.45;">${tipDisplayHtml}</div>
            </div>
        `;
    });
    
    feedbackSec.innerHTML = `
        <div class="spoken-word-log">
            <span>We heard / ได้ยินเสียง:</span> <strong>"${item.heard}"</strong>
        </div>
        
        <!-- Display dual English and Thai general feedback -->
        <div style="font-size: 0.95rem; font-weight: 500; color: white; margin-bottom: 1rem; line-height: 1.45; background: rgba(255,255,255,0.03); padding: 0.75rem; border-radius: 8px; border-left: 3px solid var(--primary);">
            <div style="margin-bottom: 4px;">🇬🇧 ${item.feedback.en}</div>
            <div style="color: var(--text-muted); font-size: 0.88rem;">🇹🇭 ${item.feedback.th}</div>
        </div>
        
        <div class="phoneme-diagnostics">
            ${diagnosticsHtml}
        </div>
    `;
    
    // Open feedback panel
    feedbackSec.classList.add('active');
}

// Checks if all input words have been practice/scored
function checkSessionProgress() {
    const allScored = wordPracticeData.every(item => item.score !== null);
    const summaryBtn = document.getElementById('btn-show-summary');
    
    if (allScored) {
        summaryBtn.disabled = false;
        summaryBtn.classList.remove('btn-secondary');
        summaryBtn.classList.add('btn-success');
        showToast("Brilliant! All words practiced. View Report Card. / ยอดเยี่ยมมาก! ฝึกครบทุกคำแล้ว กดเพื่อดูผลประเมินได้เลย", "success");
    }
}

// --- Summary Page / Results Table ---
function showSummary() {
    // 1. Double check all is scored
    const allScored = wordPracticeData.every(item => item.score !== null);
    if (!allScored) {
        showToast("Please practice and grade all words before viewing the summary.", "error");
        return;
    }
    
    // 2. Generate stats
    const totalWords = wordPracticeData.length;
    const totalScoreSum = wordPracticeData.reduce((sum, item) => sum + item.score, 0);
    const avgScore = (totalScoreSum / totalWords).toFixed(1);
    const passedCount = wordPracticeData.filter(item => item.pass).length;
    
    // 3. Render circular gauge values
    document.getElementById('report-avg-score').innerText = avgScore;
    
    // Set circle progress stroke
    const circle = document.getElementById('report-gauge-circle');
    const radius = circle.r.baseVal.value;
    const circumference = 2 * Math.PI * radius; // ~263.89
    
    circle.style.strokeDasharray = circumference;
    // Offset depends on percentage of score (avg / 10)
    const percentage = avgScore / 10;
    const offset = circumference - (percentage * circumference);
    circle.style.strokeDashoffset = offset;
    
    // 4. Update verbal summary cards - Dual English & Thai Parallel Comments
    const verdictTitle = document.getElementById('report-verdict');
    const verdictDesc = document.getElementById('report-feedback-summary');
    
    if (avgScore >= 9.0) {
        verdictTitle.innerText = "Excellent Pronunciation! / การออกเสียงยอดเยี่ยม!";
        verdictTitle.style.color = "var(--success)";
        verdictDesc.innerHTML = `
            <div style="margin-bottom: 6px; line-height: 1.4;">🇬🇧 Outstanding job, ${studentName}! You passed ${passedCount} out of ${totalWords} words with near-perfect mastery of consonants and vowel sounds. Keep up this world-class speaking standard!</div>
            <div style="color: var(--text-muted); font-size: 0.85rem; line-height: 1.4;">🇹🇭 ยอดเยี่ยมมาก ${studentName}! คุณผ่าน ${passedCount} จาก ${totalWords} คำ ด้วยทักษะการออกเสียงพยัญชนะและสระที่ยอดเยี่ยมเกือบสมบูรณ์แบบ รักษามาตรฐานการออกเสียงระดับนี้ไว้ต่อไปนะ!</div>
        `;
    } else if (avgScore >= 6.0) {
        verdictTitle.innerText = "Good Practice Session! / การฝึกฝนที่ดี!";
        verdictTitle.style.color = "var(--accent)";
        verdictDesc.innerHTML = `
            <div style="margin-bottom: 6px; line-height: 1.4;">🇬🇧 Well done, ${studentName}! You've passed the benchmark by successfully pronouncing ${passedCount} of ${totalWords} words (Average: ${avgScore}/10). Review the minor highlighted consonant blends to get a perfect score!</div>
            <div style="color: var(--text-muted); font-size: 0.85rem; line-height: 1.4;">🇹🇭 ทำได้ดีมาก ${studentName}! คุณผ่านเกณฑ์การประเมินโดยออกเสียงถูกต้อง ${passedCount} จาก ${totalWords} คำ (คะแนนเฉลี่ย: ${avgScore}/10) ทบทวนเสียงพยัญชนะที่ไฮไลท์เพิ่มเติมเพื่อคะแนนที่เต็มนะ!</div>
        `;
    } else {
        verdictTitle.innerText = "Keep Practicing! / ฝึกฝนต่อไป!";
        verdictTitle.style.color = "var(--danger)";
        verdictDesc.innerHTML = `
            <div style="margin-bottom: 6px; line-height: 1.4;">🇬🇧 Review the guide, ${studentName}! You passed ${passedCount} out of ${totalWords} words. Focus on the beginning consonants and tactile tongue placement tips word-by-word. You'll make great strides on your next attempt!</div>
            <div style="color: var(--text-muted); font-size: 0.85rem; line-height: 1.4;">🇹🇭 มาพยายามกันต่อเถอะ ${studentName}! คุณผ่าน ${passedCount} จาก ${totalWords} คำ ทบทวนการฝึกออกเสียงตามคำแนะนำและการวางตำแหน่งลิ้นทีละคำ คุณจะก้าวหน้าขึ้นมากในการฝึกครั้งต่อไปแน่นอน!</div>
        `;
    }
    
    // 5. Update Dates
    const options = { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    const dateStr = new Date().toLocaleDateString('en-US', options);
    document.getElementById('report-date-str').innerText = dateStr;
    
    // 6. Build Scores Summary Table Rows - Parallel Multi-Lingual Diagnostics
    const tableBody = document.getElementById('report-table-body');
    tableBody.innerHTML = ""; // Clear existing table
    
    wordPracticeData.forEach(item => {
        const row = document.createElement('tr');
        
        // Status Column badge styling
        const statusClass = item.pass ? 'pass' : 'fail';
        const statusText = item.pass ? 'PASS' : 'FAIL';
        
        // Generate list of errors/mismatches for table in both EN & TH
        let errorFeedbacksHtml = "";
        item.diagnostics.forEach(diag => {
            if (!diag.match) {
                const expectedSound = diag.expected;
                const heardSound = diag.heard;
                const segmentNameEn = diag.segment;
                
                // Translate segment names to Thai
                let segmentNameTh = "";
                if (segmentNameEn === "Beginning Consonant") segmentNameTh = "พยัญชนะต้น";
                else if (segmentNameEn === "Vowel Sound") segmentNameTh = "เสียงสระ";
                else if (segmentNameEn === "Ending Consonant") segmentNameTh = "ตัวสะกดท้าย";
                
                errorFeedbacksHtml += `
                    <div class="feedback-tag" style="margin-bottom: 0.5rem; display: flex; align-items: flex-start; gap: 0.5rem;">
                        <span class="feedback-bullet ${diag.class}" style="margin-top: 5px;"></span>
                        <span class="feedback-txt" style="line-height: 1.35;">
                            <div>🇬🇧 <strong>${segmentNameEn}:</strong> Correct sound is <u>'${expectedSound}'</u>, you pronounced <u>'${heardSound}'</u>.</div>
                            <div style="color: var(--text-muted); font-size: 0.82rem; margin-top: 1px;">🇹🇭 <strong>${segmentNameTh}:</strong> เสียงที่ถูกต้องคือ <u>'${expectedSound}'</u> แต่คุณออกเสียงเป็น <u>'${heardSound}'</u></div>
                        </span>
                    </div>
                `;
            }
        });
        
        // If absolutely flawless
        if (item.score === 10) {
            errorFeedbacksHtml = `
                <div class="feedback-tag" style="display: flex; align-items: center; gap: 0.5rem;">
                    <span class="feedback-bullet" style="background: var(--success);"></span>
                    <span class="feedback-txt" style="color: var(--success); font-weight: 500; line-height: 1.35;">
                        <div>🇬🇧 Flawless pronunciation! Masterful starting, vowel, and final sounds.</div>
                        <div style="font-size: 0.82rem; opacity: 0.85; margin-top: 1px;">🇹🇭 การออกเสียงถูกต้องสมบูรณ์แบบไร้ที่ติ ทั้งเสียงพยัญชนะต้น สระ และตัวสะกดท้าย</div>
                    </span>
                </div>
            `;
        }
        
        row.innerHTML = `
            <td class="word-td">${item.original}</td>
            <td class="score-td ${statusClass}" style="text-align: center;">${item.score}/10</td>
            <td style="text-align: center;">
                <span class="status-label ${statusClass}">${statusText}</span>
            </td>
            <td>
                <div class="feedback-list">
                    ${errorFeedbacksHtml}
                </div>
            </td>
        `;
        
        tableBody.appendChild(row);
    });
    
    // 7. Route Screen
    switchScreen('screen-summary');
    showToast("Overall evaluation card computed! / ใบรายงานผลประเมินถูกคำนวณแล้ว!", "success");
}

function backToPractice() {
    switchScreen('screen-practice');
}

// --- Image Export via html2canvas ---
function downloadReportCard() {
    const reportCard = document.getElementById('exportable-report-card');
    showToast("Generating high-resolution report card picture. Please wait... / กำลังสร้างรูปภาพรายงานผลประเมินความละเอียดสูง กรุณารอสักครู่...", "info");
    
    // Add canvas configuration class
    reportCard.classList.add('html2canvas-container');
    
    // Add brief delay to ensure layout class is fully painted
    setTimeout(() => {
        html2canvas(reportCard, {
            scale: 2, // High DPI retina screen quality (very crisp tables)
            useCORS: true,
            allowTaint: true,
            backgroundColor: '#090b11',
            logging: false
        }).then(canvas => {
            // Remove rendering layout class
            reportCard.classList.remove('html2canvas-container');
            
            // Output base64 data stream URL
            const imgData = canvas.toDataURL('image/png');
            
            // Clean file name based on student name
            const cleanName = studentName.replace(/[^a-zA-Z0-9]/g, '_');
            const fileName = `PhonoCheck_Report_${cleanName}.png`;
            
            // Trigger automatic browser file download
            const link = document.createElement('a');
            link.download = fileName;
            link.href = imgData;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            showToast("Report Card downloaded successfully! / ดาวน์โหลดใบรายงานผลสำเร็จแล้ว!", "success");
        }).catch(error => {
            reportCard.classList.remove('html2canvas-container');
            console.error("Canvas export failed:", error);
            showToast("Failed to generate report card image. Try taking a screenshot. / ไม่สามารถสร้างภาพประเมินผลได้ กรุณาลองใช้การแคปหน้าจอแทน", "error");
        });
    }, 100);
}
