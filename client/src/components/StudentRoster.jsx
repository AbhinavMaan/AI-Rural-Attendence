import React, { useState, useRef } from 'react';
import {
  UserPlus,
  Users,
  Search,
  Camera,
  CheckCircle2,
  X,
  Phone,
  Sparkles,
  Upload
} from 'lucide-react';
import { aiFaceService } from '../services/aiFaceService';
import { db } from '../db/attendanceDB';
import { translations } from '../locales/i18n';

export function StudentRoster({
  students,
  selectedClassId,
  onStudentAdded,
  lang
}) {
  const t = translations[lang];
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state for new student enrollment
  const [rollNo, setRollNo] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState('M');
  const [parentName, setParentName] = useState('');
  const [parentContact, setParentContact] = useState('');
  const [address, setAddress] = useState('');
  const [photoUrl, setPhotoUrl] = useState(null);
  const [faceDescriptor, setFaceDescriptor] = useState(null);

  const videoRef = useRef(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const filtered = students.filter(s =>
    `${s.first_name} ${s.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    String(s.roll_no).includes(searchTerm) ||
    (s.guardian_name && s.guardian_name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleStartCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsCameraActive(true);
      }
    } catch (err) {
      console.warn('Camera failed for enrollment:', err);
      alert('Camera access unavailable. You can use upload or avatar generator.');
    }
  };

  const handleCapturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0, 240, 240);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setPhotoUrl(dataUrl);

    // Extract face descriptor
    const descriptor = aiFaceService.extractFaceDescriptor(canvas);
    setFaceDescriptor(descriptor);

    // Stop stream
    if (videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop());
    }
    setIsCameraActive(false);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    if (!firstName || !lastName || !rollNo) {
      alert('Please provide student name and roll number.');
      return;
    }

    const initials = `${firstName[0]}${lastName[0]}`.toUpperCase();
    const avatar = photoUrl || `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" rx="60" fill="%2310B981"/><text x="60" y="72" font-size="44" font-family="Arial" font-weight="bold" fill="white" text-anchor="middle">${initials}</text></svg>`;

    const newStudent = {
      id: `std-${selectedClassId}-${Date.now()}`,
      class_id: selectedClassId,
      roll_no: parseInt(rollNo, 10),
      first_name: firstName,
      last_name: lastName,
      gender,
      guardian_name: parentName || 'Guardian',
      guardian_contact: parentContact || '+91 98261 00000',
      address: address || 'Village Rampur',
      photo_url: avatar,
      face_descriptor: faceDescriptor,
      is_active: 1,
      updated_at: new Date().toISOString()
    };

    // Save to local IndexedDB
    await db.students.put(newStudent);

    // Also queue for server sync
    await db.sync_queue.add({
      type: 'ENROLL_STUDENT',
      record_id: newStudent.id,
      payload: newStudent,
      status: 'pending',
      retry_count: 0,
      timestamp: new Date().toISOString()
    });

    onStudentAdded(newStudent);
    setIsModalOpen(false);

    // Reset form
    setFirstName('');
    setLastName('');
    setRollNo('');
    setParentName('');
    setParentContact('');
    setPhotoUrl(null);
    setFaceDescriptor(null);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-5 mb-6">

      {/* Top Header & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            <span>{t.tabRoster}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
              {students.length} Enrolled
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Student biometric profiles & contact records stored locally for offline access.
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          {/* Search Input */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search name or roll no..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-stone-50 border border-stone-300 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          {/* Enroll Student Button */}
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold shadow-xs transition-colors flex items-center space-x-1.5 shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>{t.enrollStudent}</span>
          </button>
        </div>
      </div>

      {/* Student Table / Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-5">
        {filtered.map((student) => (
          <div
            key={student.id}
            className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/50 hover:bg-white hover:border-emerald-300 transition-all shadow-2xs flex items-center space-x-3"
          >
            <img
              src={student.photo_url}
              alt={student.first_name}
              className="w-12 h-12 rounded-full object-cover border border-white shadow-xs shrink-0"
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-1.5">
                <span className="font-black text-xs text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                  #{student.roll_no}
                </span>
                <h4 className="font-bold text-sm text-slate-900 truncate">
                  {student.first_name} {student.last_name}
                </h4>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                Guardian: {student.guardian_name}
              </p>
              <div className="flex items-center space-x-2 text-[10px] text-slate-400 mt-1">
                <span>{student.gender === 'M' ? 'Boy' : 'Girl'}</span>
                <span>•</span>
                <span className="flex items-center gap-0.5 text-emerald-700 font-medium">
                  <Phone className="w-2.5 h-2.5" />
                  {student.guardian_contact}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* New Student Enrollment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-600" />
                <span>{t.enrollStudent}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="space-y-4 mt-4">

              {/* Photo & Biometric Capture Box */}
              <div className="bg-stone-50 border border-dashed border-stone-300 rounded-xl p-4 text-center">
                {photoUrl ? (
                  <div className="flex flex-col items-center">
                    <img src={photoUrl} alt="Captured" className="w-24 h-24 rounded-full object-cover border-2 border-emerald-500 shadow-md mb-2" />
                    <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      Face Features Extracted & Stored
                    </span>
                    <button
                      type="button"
                      onClick={() => setPhotoUrl(null)}
                      className="text-xs text-rose-600 underline mt-1"
                    >
                      Retake Photo
                    </button>
                  </div>
                ) : isCameraActive ? (
                  <div className="flex flex-col items-center">
                    <video ref={videoRef} playsInline muted className="w-48 h-36 object-cover rounded-xl border border-emerald-500 mb-2" />
                    <button
                      type="button"
                      onClick={handleCapturePhoto}
                      className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
                    >
                      Capture Photo
                    </button>
                  </div>
                ) : (
                  <div>
                    <Camera className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-700 mb-2">
                      Reference Photo for AI Face Match
                    </p>
                    <button
                      type="button"
                      onClick={handleStartCamera}
                      className="px-3.5 py-1.5 bg-emerald-700 text-white rounded-xl text-xs font-bold mr-2"
                    >
                      Take Photo with Camera
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl p-2.5 text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="e.g. Manav"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl p-2.5 text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="e.g. Dixit"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Roll No *
                  </label>
                  <input
                    type="number"
                    required
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl p-2.5 text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="e.g. 19"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Gender
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl p-2.5 text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    <option value="M">Boy (बालक)</option>
                    <option value="F">Girl (बालिका)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Guardian Name
                  </label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl p-2.5 text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="e.g. Dinesh Dixit"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={parentContact}
                    onChange={(e) => setParentContact(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl p-2.5 text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
                    placeholder="+91 98261..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Village / Ward Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl p-2.5 text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Village Rampur, Ward 2"
                />
              </div>

              <div className="pt-3 border-t border-stone-200 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-stone-100 text-slate-700 rounded-xl text-xs font-semibold hover:bg-stone-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-xs"
                >
                  Save & Enroll (Offline Ready)
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
