import http from 'node:http';

const PORT = process.env.TEST_PORT || 3099;

function post(url, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const parsed = new URL(url);
    const req = http.request({
      hostname: parsed.hostname,
      port: parsed.port,
      path: parsed.pathname + parsed.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, res => {
      let resData = '';
      res.on('data', chunk => resData += chunk);
      res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(resData) }));
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(data) }));
    }).on('error', reject);
  });
}

async function testSync() {
  console.log(`Testing Offline-to-Central Sync Mechanism on port ${PORT}...`);

  const offlineRecord = {
    id: 'att-test-offline-daily',
    school_id: 'school-rampur-01',
    class_id: 'class-5a',
    date: '2026-11-20',
    teacher_id: 'teacher-sunita',
    total_enrolled: 18,
    present_count: 16,
    absent_count: 2,
    present_student_ids: ['std-5a-01', 'std-5a-02', 'std-5a-03', 'std-5a-04'],
    absent_student_ids: ['std-5a-05', 'std-5a-13'],
    detection_summary: {
      faces_detected: 16,
      matched_count: 16,
      avg_confidence: 0.94,
      auto_verified: true
    },
    method: 'ai_assisted',
    remarks: 'Daily attendance verified and synced.'
  };

  const offlineStudentUpdate = {
    id: 'std-5a-01',
    class_id: 'class-5a',
    roll_no: 1,
    first_name: 'Aarav',
    last_name: 'Patel',
    gender: 'M',
    guardian_name: 'Mahesh Patel',
    guardian_contact: '+91 98261 11001',
    address: 'Updated Ward 1 Rampur'
  };

  const pushRes = await post(`http://127.0.0.1:${PORT}/api/sync/push`, {
    client_id: 'test-device-pwa-01',
    records: [offlineRecord],
    students: [offlineStudentUpdate]
  });

  console.log('Sync Push Result:', pushRes.data);
  if (!pushRes.data.success || (pushRes.data.inserted + pushRes.data.updated) !== 1 || pushRes.data.studentsUpdated !== 1) {
    throw new Error('Sync push failed: unexpected result');
  }

  const pullRes = await get(`http://127.0.0.1:${PORT}/api/sync/pull?since=2026-11-20T00:00:00.000Z`);
  console.log(`Sync Pull Result: fetched ${pullRes.data.attendance.length} attendance updates.`);

  console.log('SYNC PROTOCOL VERIFIED: PASS');
}

testSync().catch(err => {
  console.error('Sync test error:', err);
  process.exit(1);
});
