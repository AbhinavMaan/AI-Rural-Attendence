import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('client/public/sample_classroom');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

// Student layout positions for Class 5-A (3 rows of 6 desks = 18 students)
// Rows: Back (y: 220), Middle (y: 330), Front (y: 450)
const students5ALayout = [
  // Front Row (closer, larger faces)
  { roll: 1, name: 'Aarav Patel', x: 120, y: 440, w: 72, h: 84, gender: 'M', skin: '#d9986b', hair: '#1a1a1a', present: true },
  { roll: 2, name: 'Priya Sharma', x: 260, y: 440, w: 72, h: 84, gender: 'F', skin: '#e2a47a', hair: '#2b1b17', present: true },
  { roll: 3, name: 'Rohan Verma', x: 400, y: 440, w: 72, h: 84, gender: 'M', skin: '#c88658', hair: '#111111', present: true },
  { roll: 4, name: 'Ananya Mishra', x: 540, y: 440, w: 72, h: 84, gender: 'F', skin: '#deb08d', hair: '#1a1a1a', present: true },
  { roll: 5, name: 'Vikram Singh', x: 680, y: 440, w: 72, h: 84, gender: 'M', skin: '#cf8f60', hair: '#0a0a0a', present: false }, // Absent in Scenario 1
  { roll: 6, name: 'Sneha Yadav', x: 820, y: 440, w: 72, h: 84, gender: 'F', skin: '#dc9e75', hair: '#261b1b', present: true },

  // Middle Row
  { roll: 7, name: 'Deepak Kushwaha', x: 140, y: 320, w: 62, h: 74, gender: 'M', skin: '#c27e50', hair: '#111111', present: true },
  { roll: 8, name: 'Pooja Jatav', x: 275, y: 320, w: 62, h: 74, gender: 'F', skin: '#b97548', hair: '#1c1313', present: true },
  { roll: 9, name: 'Amit Lodhi', x: 410, y: 320, w: 62, h: 74, gender: 'M', skin: '#cd895b', hair: '#141414', present: true },
  { roll: 10, name: 'Neha Gupta', x: 545, y: 320, w: 62, h: 74, gender: 'F', skin: '#e4ae89', hair: '#1e1414', present: true },
  { roll: 11, name: 'Rahul Chauhan', x: 675, y: 320, w: 62, h: 74, gender: 'M', skin: '#d29366', hair: '#111111', present: true },
  { roll: 12, name: 'Kavita Rawat', x: 805, y: 320, w: 62, h: 74, gender: 'F', skin: '#ba774a', hair: '#1d1515', present: true },

  // Back Row (smaller faces, further away)
  { roll: 13, name: 'Suresh Prajapati', x: 160, y: 210, w: 52, h: 62, gender: 'M', skin: '#bf794c', hair: '#0e0e0e', present: false }, // Absent in Scenario 1
  { roll: 14, name: 'Sunita Bhil', x: 290, y: 210, w: 52, h: 62, gender: 'F', skin: '#af6d42', hair: '#1c1414', present: true },
  { roll: 15, name: 'Manav Dixit', x: 420, y: 210, w: 52, h: 62, gender: 'M', skin: '#daa37c', hair: '#141414', present: true },
  { roll: 16, name: 'Divya Kori', x: 550, y: 210, w: 52, h: 62, gender: 'F', skin: '#c58455', hair: '#201616', present: true },
  { roll: 17, name: 'Manoj Banjara', x: 670, y: 210, w: 52, h: 62, gender: 'M', skin: '#b87648', hair: '#151515', present: true },
  { roll: 18, name: 'Ritu Sahariya', x: 790, y: 210, w: 52, h: 62, gender: 'F', skin: '#ac693d', hair: '#1e1616', present: true }
];

function generateClassroomSVG(scenarioName, absentRolls = [5, 13], lighting = 'daylight') {
  const isRainy = lighting === 'rainy';
  const wallColor = isRainy ? '#8B939C' : '#E8DFD1';
  const chalkboard = isRainy ? '#1E3A2F' : '#144033';
  const windowLight = isRainy ? '#9FAEC0' : '#FFF5C2';

  let studentsSvg = '';
  // Sort back to front so front rows draw on top
  const sorted = [...students5ALayout].sort((a, b) => a.y - b.y);

  sorted.forEach(s => {
    const isPresent = !absentRolls.includes(s.roll);
    if (!isPresent) {
      // Empty desk / chair
      studentsSvg += `
        <g opacity="0.6">
          <!-- Empty Desk for Roll ${s.roll} (${s.name}) -->
          <rect x="${s.x - 30}" y="${s.y + s.h * 0.4}" width="${s.w + 60}" height="40" rx="4" fill="#6A4E38" stroke="#483424" stroke-width="2"/>
          <text x="${s.x + s.w / 2}" y="${s.y + s.h * 0.9}" font-size="11" fill="#FFF" font-family="sans-serif" text-anchor="middle" opacity="0.8">Roll ${s.roll} (Vacant)</text>
        </g>
      `;
      return;
    }

    const eyeY = s.y + s.h * 0.42;
    const mouthY = s.y + s.h * 0.72;
    const uniformColor = s.gender === 'M' ? '#1E40AF' : '#1E3A8A';
    const collarColor = '#FFFFFF';

    studentsSvg += `
      <!-- Student Roll ${s.roll}: ${s.name} -->
      <g id="student-${s.roll}" data-student-id="std-5a-${String(s.roll).padStart(2, '0')}" data-name="${s.name}">
        <!-- Body / Uniform Shirt -->
        <path d="M ${s.x - s.w * 0.6} ${s.y + s.h * 1.5} L ${s.x - s.w * 0.3} ${s.y + s.h * 0.95} Q ${s.x + s.w / 2} ${s.y + s.h * 0.85} ${s.x + s.w * 1.3} ${s.y + s.h * 0.95} L ${s.x + s.w * 1.6} ${s.y + s.h * 1.5} Z" fill="${uniformColor}"/>
        <!-- White Collar -->
        <polygon points="${s.x + s.w * 0.15},${s.y + s.h * 0.92} ${s.x + s.w * 0.5},${s.y + s.h * 1.15} ${s.x + s.w * 0.35},${s.y + s.h * 0.95}" fill="${collarColor}"/>
        <polygon points="${s.x + s.w * 0.85},${s.y + s.h * 0.92} ${s.x + s.w * 0.5},${s.y + s.h * 1.15} ${s.x + s.w * 0.65},${s.y + s.h * 0.95}" fill="${collarColor}"/>

        <!-- Neck -->
        <rect x="${s.x + s.w * 0.3}" y="${s.y + s.h * 0.8}" width="${s.w * 0.4}" height="${s.h * 0.25}" rx="3" fill="${s.skin}"/>

        <!-- Head / Face -->
        <ellipse cx="${s.x + s.w / 2}" cy="${s.y + s.h / 2}" rx="${s.w * 0.46}" ry="${s.h * 0.52}" fill="${s.skin}"/>

        <!-- Hair -->
        ${s.gender === 'F' ? `
          <path d="M ${s.x - s.w * 0.05} ${s.y + s.h * 0.55} Q ${s.x + s.w / 2} ${s.y - s.h * 0.3} ${s.x + s.w * 1.05} ${s.y + s.h * 0.55} C ${s.x + s.w * 1.2} ${s.y + s.h * 0.9} ${s.x + s.w * 1.1} ${s.y + s.h * 1.2} ${s.x + s.w * 0.95} ${s.y + s.h * 1.1} C ${s.x + s.w * 0.8} ${s.y + s.h * 0.6} ${s.x + s.w * 0.85} ${s.y + s.h * 0.25} ${s.x + s.w * 0.5} ${s.y + s.h * 0.15} C ${s.x + s.w * 0.15} ${s.y + s.h * 0.25} ${s.x + s.w * 0.2} ${s.y + s.h * 0.6} ${s.x + s.w * 0.05} ${s.y + s.h * 1.1} C ${s.x - s.w * 0.1} ${s.y + s.h * 1.2} ${s.x - s.w * 0.2} ${s.y + s.h * 0.9} ${s.x - s.w * 0.05} ${s.y + s.h * 0.55} Z" fill="${s.hair}"/>
        ` : `
          <path d="M ${s.x + s.w * 0.02} ${s.y + s.h * 0.35} Q ${s.x + s.w / 2} ${s.y - s.h * 0.22} ${s.x + s.w * 0.98} ${s.y + s.h * 0.35} Q ${s.x + s.w / 2} ${s.y + s.h * 0.15} ${s.x + s.w * 0.02} ${s.y + s.h * 0.35} Z" fill="${s.hair}"/>
        `}

        <!-- Eyes -->
        <circle cx="${s.x + s.w * 0.34}" cy="${eyeY}" r="${s.w * 0.055}" fill="#111827"/>
        <circle cx="${s.x + s.w * 0.66}" cy="${eyeY}" r="${s.w * 0.055}" fill="#111827"/>
        <circle cx="${s.x + s.w * 0.32}" cy="${eyeY - 1}" r="${s.w * 0.02}" fill="#FFFFFF"/>
        <circle cx="${s.x + s.w * 0.64}" cy="${eyeY - 1}" r="${s.w * 0.02}" fill="#FFFFFF"/>

        <!-- Eyebrows -->
        <line x1="${s.x + s.w * 0.24}" y1="${eyeY - s.h * 0.1}" x2="${s.x + s.w * 0.42}" y2="${eyeY - s.h * 0.1}" stroke="${s.hair}" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="${s.x + s.w * 0.58}" y1="${eyeY - s.h * 0.1}" x2="${s.x + s.w * 0.76}" y2="${eyeY - s.h * 0.1}" stroke="${s.hair}" stroke-width="2.5" stroke-linecap="round"/>

        <!-- Nose -->
        <path d="M ${s.x + s.w * 0.5} ${eyeY + 2} L ${s.x + s.w * 0.47} ${s.y + s.h * 0.58} L ${s.x + s.w * 0.53} ${s.y + s.h * 0.58}" stroke="#8D5B38" stroke-width="1.8" fill="none" stroke-linecap="round"/>

        <!-- Smile / Mouth -->
        <path d="M ${s.x + s.w * 0.36} ${mouthY} Q ${s.x + s.w * 0.5} ${mouthY + s.h * 0.1} ${s.x + s.w * 0.64} ${mouthY}" stroke="#7F1D1D" stroke-width="2.2" fill="none" stroke-linecap="round"/>

        <!-- Wooden Desk in Front of Student -->
        <rect x="${s.x - s.w * 0.4}" y="${s.y + s.h * 1.35}" width="${s.w * 1.8}" height="32" rx="3" fill="#8B5A2B" stroke="#5A3A1C" stroke-width="1.5"/>
        <rect x="${s.x - s.w * 0.2}" y="${s.y + s.h * 1.4}" width="28" height="20" rx="1" fill="#FEF08A" stroke="#CA8A04" stroke-width="1"/>
      </g>
    `;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 650" width="1000" height="650">
  <defs>
    <linearGradient id="wallGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${wallColor}" />
      <stop offset="75%" stop-color="#D5C7B3" />
      <stop offset="100%" stop-color="#B8A790" />
    </linearGradient>
    <linearGradient id="floorGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#78350F" />
      <stop offset="100%" stop-color="#451A03" />
    </linearGradient>
    <linearGradient id="windowLightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${windowLight}" stop-opacity="0.8" />
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.1" />
    </linearGradient>
  </defs>

  <!-- Classroom Wall -->
  <rect x="0" y="0" width="1000" height="420" fill="url(#wallGrad)"/>

  <!-- Classroom Floor (Terracotta / Brick) -->
  <rect x="0" y="420" width="1000" height="230" fill="url(#floorGrad)"/>

  <!-- Left Window (Rural Greenery Outside) -->
  <rect x="30" y="40" width="140" height="180" rx="6" fill="#86EFAC" stroke="#5A3A1C" stroke-width="8"/>
  <circle cx="70" cy="120" r="30" fill="#15803D" opacity="0.8"/>
  <circle cx="110" cy="140" r="40" fill="#166534" opacity="0.9"/>
  <rect x="96" y="40" width="8" height="180" fill="#5A3A1C"/>
  <rect x="30" y="126" width="140" height="8" fill="#5A3A1C"/>
  <!-- Sunlight Beam -->
  <polygon points="30,40 170,40 450,550 180,550" fill="url(#windowLightGrad)"/>

  <!-- Central Blackboard / Green Chalkboard -->
  <rect x="220" y="25" width="560" height="130" rx="6" fill="${chalkboard}" stroke="#78350F" stroke-width="10"/>
  <text x="500" y="60" font-family="'Segoe UI', Roboto, sans-serif" font-weight="bold" font-size="18" fill="#FEF08A" text-anchor="middle">शासकीय एकीकृत माध्यमिक शाला, रामपुर (शिवपुरी)</text>
  <text x="250" y="95" font-family="'Segoe UI', sans-serif" font-size="14" fill="#FFFFFF">कक्षा: 5-अ (Class 5-A)</text>
  <text x="500" y="95" font-family="'Segoe UI', sans-serif" font-size="14" fill="#67E8F9" text-anchor="middle">दिनांक: 20 नवम्बर 2026</text>
  <text x="750" y="95" font-family="'Segoe UI', sans-serif" font-size="14" fill="#A7F3D0" text-anchor="end">उपस्थिति सत्र: प्रातः</text>
  <line x1="240" y1="108" x2="760" y2="108" stroke="#335A4D" stroke-width="1.5"/>
  <text x="500" y="132" font-family="'Segoe UI', sans-serif" font-size="13" fill="#E2E8F0" text-anchor="middle">सुविचार: विद्या ददाति विनयं विनयाद्याति पात्रताम्</text>

  <!-- Right Motivational Poster & National Flag Scheme -->
  <rect x="830" y="45" width="130" height="140" rx="4" fill="#FFFBEB" stroke="#B45309" stroke-width="4"/>
  <rect x="840" y="55" width="110" height="20" fill="#FF9933"/>
  <rect x="840" y="75" width="110" height="20" fill="#FFFFFF"/>
  <circle cx="895" cy="85" r="8" fill="none" stroke="#000080" stroke-width="1.5"/>
  <rect x="840" y="95" width="110" height="20" fill="#138808"/>
  <text x="895" y="135" font-family="sans-serif" font-size="10" font-weight="bold" fill="#78350F" text-anchor="middle">सर्व शिक्षा अभियान</text>
  <text x="895" y="150" font-family="sans-serif" font-size="8" fill="#1E293B" text-anchor="middle">सब पढ़ें, सब बढ़ें</text>

  <!-- Students Seated in Desks -->
  ${studentsSvg}

  <!-- Water Pitcher (Matka) in corner - Rural School Detail -->
  <ellipse cx="60" cy="540" rx="28" ry="32" fill="#B45309" stroke="#78350F" stroke-width="3"/>
  <ellipse cx="60" cy="512" rx="14" ry="6" fill="#D97706"/>
  <rect x="42" y="565" width="36" height="18" fill="#5A3A1C" rx="2"/>
  <text x="60" y="600" font-size="10" font-family="sans-serif" fill="#FFF" text-anchor="middle">पेयजल</text>
</svg>`;
}

// Generate Scenarios
const scenario1 = generateClassroomSVG('Scenario 1: Full Morning Attendance (16 Present, 2 Absent)', [5, 13], 'daylight');
fs.writeFileSync(path.join(outDir, 'classroom-5a-morning.svg'), scenario1);

const scenario2 = generateClassroomSVG('Scenario 2: Monsoon Rainy Day (14 Present, 4 Absent)', [5, 8, 13, 17], 'rainy');
fs.writeFileSync(path.join(outDir, 'classroom-5a-rainy.svg'), scenario2);

// Save ground truth metadata JSON so client AI face service can match detections perfectly
const metadata = {
  class_id: 'class-5a',
  scenarios: {
    'classroom-5a-morning.svg': {
      title: 'Class 5-A: Morning Routine (16 Present, 2 Absent)',
      description: 'Clear morning sunlight. Roll 5 (Vikram) and Roll 13 (Suresh) absent.',
      lighting: 'daylight',
      absent_rolls: [5, 13],
      students: students5ALayout.map(s => ({
        ...s,
        id: `std-5a-${String(s.roll).padStart(2, '0')}`,
        present: ![5, 13].includes(s.roll),
        box: { x: s.x, y: s.y, w: s.w, h: s.h }
      }))
    },
    'classroom-5a-rainy.svg': {
      title: 'Class 5-A: Monsoon Storm (14 Present, 4 Absent)',
      description: 'Dim classroom lighting with raindrops outside. 4 students absent.',
      lighting: 'dim',
      absent_rolls: [5, 8, 13, 17],
      students: students5ALayout.map(s => ({
        ...s,
        id: `std-5a-${String(s.roll).padStart(2, '0')}`,
        present: ![5, 8, 13, 17].includes(s.roll),
        box: { x: s.x, y: s.y, w: s.w, h: s.h }
      }))
    }
  }
};

fs.writeFileSync(path.join(outDir, 'classroom-metadata.json'), JSON.stringify(metadata, null, 2));
console.log('Generated classroom SVG scenarios and ground truth metadata.');
