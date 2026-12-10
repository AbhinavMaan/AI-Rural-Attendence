'use client';
import React, { useState, useRef } from 'react';
import {
  UserPlus,
  Users,
  Search,
  Camera,
  Upload,
  CheckCircle2,
  X,
  Phone,
  Edit2
} from 'lucide-react';
import { aiFaceService } from '../services/aiFaceService';

export function StudentRoster({
  students,
  selectedClassId,
  onStudentAdded,
  onStudentUpdated
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  const [rollNo, setRollNo] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState('M');
  const [parentName, setParentName] = useState('');
  const [parentContact, setParentContact] = useState('');
  const [address, setAddress] = useState('');
  const [photoUrl, setPhotoUrl] = useState(null);
  const [faceDescriptor, setFaceDescriptor] = useState(null);
  const [photoError, setPhotoError] = useState('');

  const videoRef = useRef(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const filtered = students.filter(s =>
    `${s.first_name} ${s.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    String(s.roll_no).includes(searchTerm) ||
    (s.guardian_name && s.guardian_name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const openEnrollModal = () => {
    setFirstName('');
    setLastName('');
    const maxRoll = students.reduce((max, s) => Math.max(max, Number(s.roll_no) || 0), 0);
    setRollNo(String(maxRoll + 1));
    setGender('M');
    setParentName('');
    setParentContact('');
    setAddress('');
    setPhotoUrl(null);
    setFaceDescriptor(null);
    setPhotoError('');
    setIsEnrollModalOpen(true);
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setFirstName(student.first_name);
    setLastName(student.last_name);
    setRollNo(String(student.roll_no));
    setGender(student.gender || 'M');
    setParentName(student.guardian_name || '');
    setParentContact(student.guardian_contact || '');
    setAddress(student.address || '');
    setPhotoUrl(student.photo_url || null);
    setFaceDescriptor(student.face_descriptor || null);
    setPhotoError('');
  };

  const closeModals = () => {
    if (isCameraActive && videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop());
    }
    setIsCameraActive(false);
    setIsEnrollModalOpen(false);
    setEditingStudent(null);
    setPhotoError('');
  };

  const handleStartCamera = async () => {
    setPhotoError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsCameraActive(true);
      }
    } catch (err) {
      console.warn('Camera error:', err);
      alert('Camera not available. Please upload a photo file instead.');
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
    setFaceDescriptor(aiFaceService.extractFaceDescriptor(canvas));
    setPhotoError('');

    if (videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop());
    }
    setIsCameraActive(false);
  };

  const handlePhotoFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 240;
        canvas.height = 240;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 240, 240);
        const resizedDataUrl = canvas.toDataURL('image/jpeg', 0.9);
        setPhotoUrl(resizedDataUrl);
        setFaceDescriptor(aiFaceService.extractFaceDescriptor(canvas));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !rollNo) {
      alert('Please enter student name and roll number.');
      return;
    }

    // Photo is mandatory when enrolling a new student
    if (!editingStudent && !photoUrl) {
      setPhotoError('Please upload or capture a student photo before saving.');
      return;
    }

    if (editingStudent) {
      const updated = {
        ...editingStudent,
        roll_no: parseInt(rollNo, 10),
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        gender,
        guardian_name: parentName.trim(),
        guardian_contact: parentContact.trim(),
        address: address.trim(),
        photo_url: photoUrl || editingStudent.photo_url,
        face_descriptor: faceDescriptor || editingStudent.face_descriptor,
        updated_at: new Date().toISOString()
      };
      await onStudentUpdated(updated);
      closeModals();
    } else {
      const newStudent = {
        id: `std-${selectedClassId}-${Date.now()}`,
        class_id: selectedClassId,
        roll_no: parseInt(rollNo, 10),
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        gender,
        guardian_name: parentName.trim() || 'Guardian',
        guardian_contact: parentContact.trim() || 'N/A',
        address: address.trim() || 'N/A',
        photo_url: photoUrl,
        face_descriptor: faceDescriptor,
        is_active: 1,
        updated_at: new Date().toISOString()
      };

      await onStudentAdded(newStudent);
      closeModals();
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-5 mb-5">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200">
        <div>
          <h3 className="font-bold text-gray-800 text-base flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            <span>Students List (Class 5-A)</span>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
              {students.length} Total
            </span>
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Add new students or edit existing student details
          </p>
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search name or roll no..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-md pl-8 pr-3 py-1.5 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            onClick={openEnrollModal}
            className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center space-x-1.5 shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {/* Students Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
        {filtered.map((student) => (
          <div
            key={student.id}
            className="p-3 rounded-md border border-gray-200 bg-gray-50 hover:bg-white flex flex-col justify-between"
          >
            <div className="flex items-start space-x-3">
              <img
                src={student.photo_url}
                alt={student.first_name}
                className="w-11 h-11 rounded-full object-cover border border-gray-300 shrink-0"
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <span className="font-bold text-xs text-blue-800 bg-blue-100 px-1.5 py-0.5 rounded">
                      #{student.roll_no}
                    </span>
                    <h4 className="font-semibold text-sm text-gray-900 truncate">
                      {student.first_name} {student.last_name}
                    </h4>
                  </div>
                  <span className="text-[10px] text-gray-600 bg-gray-200 px-1.5 py-0.5 rounded">
                    {student.gender === 'M' ? 'Boy' : 'Girl'}
                  </span>
                </div>

                <p className="text-[11px] text-gray-600 truncate mt-1">
                  Guardian: {student.guardian_name}
                </p>

                <div className="flex items-center space-x-2 text-[10px] text-gray-500 mt-1">
                  <span className="flex items-center gap-0.5 text-blue-700">
                    <Phone className="w-2.5 h-2.5" />
                    {student.guardian_contact}
                  </span>
                  <span>•</span>
                  <span className="truncate max-w-[110px]">{student.address || 'N/A'}</span>
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-gray-200 flex items-center justify-end">
              <button
                onClick={() => openEditModal(student)}
                className="px-2.5 py-1 bg-white hover:bg-blue-50 text-gray-700 hover:text-blue-700 rounded text-xs font-medium flex items-center space-x-1 border border-gray-300"
              >
                <Edit2 className="w-3 h-3" />
                <span>Edit</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Student Modal */}
      {(isEnrollModalOpen || editingStudent) && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-5 shadow-xl border border-gray-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <h3 className="font-bold text-gray-800 text-base">
                {editingStudent ? 'Edit Student Details' : 'Enroll New Student'}
              </h3>
              <button onClick={closeModals} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="space-y-3.5 mt-4">

              {/* Mandatory Photo Upload / Camera */}
              <div className={`bg-gray-50 border border-dashed rounded-md p-3 text-center ${
                photoError ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}>
                {photoUrl ? (
                  <div className="flex flex-col items-center">
                    <img
                      src={photoUrl}
                      alt="Student"
                      className="w-20 h-20 rounded-full object-cover border-2 border-blue-500 mb-2"
                    />
                    <span className="text-xs font-medium text-green-700">Photo Selected</span>
                    <button
                      type="button"
                      onClick={() => { setPhotoUrl(null); setFaceDescriptor(null); }}
                      className="text-xs text-red-600 underline mt-1"
                    >
                      Remove / Change Photo
                    </button>
                  </div>
                ) : isCameraActive ? (
                  <div className="flex flex-col items-center">
                    <video ref={videoRef} playsInline muted className="w-44 h-32 object-cover rounded border border-blue-500 mb-2" />
                    <button
                      type="button"
                      onClick={handleCapturePhoto}
                      className="px-3 py-1.5 bg-blue-600 text-white rounded text-xs font-medium"
                    >
                      Capture Photo
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-semibold text-gray-700 mb-2">
                      Student Photo {!editingStudent && <span className="text-red-600">* (Required)</span>}
                    </p>
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <label className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium cursor-pointer flex items-center gap-1">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoFileUpload}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={handleStartCamera}
                        className="px-3 py-1.5 bg-gray-700 hover:bg-gray-800 text-white rounded text-xs font-medium flex items-center gap-1"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Use Camera</span>
                      </button>
                    </div>
                  </div>
                )}
                {photoError && (
                  <p className="text-xs text-red-600 font-medium mt-2">{photoError}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs"
                    placeholder="First name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs"
                    placeholder="Last name"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Roll No *</label>
                  <input
                    type="number"
                    required
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value)}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs bg-white"
                  >
                    <option value="M">Boy</option>
                    <option value="F">Girl</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Guardian Name</label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs"
                    placeholder="Parent / Guardian"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={parentContact}
                    onChange={(e) => setParentContact(e.target.value)}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs"
                    placeholder="+91 ..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs"
                  placeholder="Address"
                />
              </div>

              <div className="pt-3 border-t border-gray-200 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={closeModals}
                  className="px-3.5 py-1.5 bg-gray-100 text-gray-700 rounded text-xs font-medium hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold flex items-center space-x-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{editingStudent ? 'Save Changes' : 'Enroll Student'}</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
