import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { tenantApi } from "../lib/api";

export function TenantProfilePage() {
  const { token } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [currentAddress, setCurrentAddress] = useState("");
  const [permanentAddress, setPermanentAddress] = useState("");

  const [educationLevel, setEducationLevel] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [course, setCourse] = useState("");
  const [branch, setBranch] = useState("");
  const [studyYear, setStudyYear] = useState("");
  const [graduationYear, setGraduationYear] = useState("");
  const [examPreparation, setExamPreparation] = useState("");
  const [coachingName, setCoachingName] = useState("");

  const [fatherName, setFatherName] = useState("");
  const [fatherPhone, setFatherPhone] = useState("");
  const [motherName, setMotherName] = useState("");
  const [motherPhone, setMotherPhone] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [parentPermanentAddress, setParentPermanentAddress] = useState("");

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    tenantApi
      .getProfile(token)
      .then((res) => {
        if (!cancelled) {
          const u = res.data;
          setName(u.name);
          setPhone(u.phone);
          setEmail(u.email || "");

          const p = u.tenantProfile;
          if (p) {
            setDateOfBirth(
              p.dateOfBirth ? p.dateOfBirth.split("T")[0] : ""
            );
            setGender(p.gender || "");
            setCurrentAddress(p.currentAddress || "");
            setPermanentAddress(p.permanentAddress || "");
            setEducationLevel(p.educationLevel || "");
            setCollegeName(p.collegeName || "");
            setCourse(p.course || "");
            setBranch(p.branch || "");
            setStudyYear(p.studyYear || "");
            setGraduationYear(
              p.graduationYear ? String(p.graduationYear) : ""
            );
            setExamPreparation(p.examPreparation || "");
            setCoachingName(p.coachingName || "");

            const pd = p.parentDetails;
            if (pd) {
              setFatherName(pd.fatherName || "");
              setFatherPhone(pd.fatherPhone || "");
              setMotherName(pd.motherName || "");
              setMotherPhone(pd.motherPhone || "");
              setGuardianName(pd.guardianName || "");
              setGuardianPhone(pd.guardianPhone || "");
              setParentPermanentAddress(pd.permanentAddress || "");
            }
          }
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load profile."
          );
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSuccessMessage(null);

    const parsedGradYear = graduationYear.trim()
      ? Number(graduationYear)
      : null;
    if (
      parsedGradYear !== null &&
      (!Number.isInteger(parsedGradYear) || parsedGradYear < 1950)
    ) {
      setError("Graduation year must be a valid integer.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await tenantApi.updateProfile(token, {
        dateOfBirth: dateOfBirth || null,
        gender: gender.trim() || null,
        currentAddress: currentAddress.trim() || null,
        permanentAddress: permanentAddress.trim() || null,
        educationLevel: educationLevel.trim() || null,
        collegeName: collegeName.trim() || null,
        course: course.trim() || null,
        branch: branch.trim() || null,
        studyYear: studyYear.trim() || null,
        graduationYear: parsedGradYear,
        examPreparation: examPreparation.trim() || null,
        coachingName: coachingName.trim() || null,
        parentDetails: {
          fatherName: fatherName.trim() || null,
          fatherPhone: fatherPhone.trim() || null,
          motherName: motherName.trim() || null,
          motherPhone: motherPhone.trim() || null,
          guardianName: guardianName.trim() || null,
          guardianPhone: guardianPhone.trim() || null,
          permanentAddress: parentPermanentAddress.trim() || null,
        },
      });
      setSuccessMessage(res.message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update profile."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Keep your personal, education, and guardian details up to date
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {successMessage}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Loading profile...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Account Info (read-only) */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Account Information
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
              <div>
                <span className="text-xs text-slate-500">Name</span>
                <p className="font-semibold text-slate-900">{name}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Phone</span>
                <p className="font-semibold text-slate-900">{phone}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Email</span>
                <p className="font-semibold text-slate-900">{email || "—"}</p>
              </div>
            </div>
          </section>

          {/* Personal Details */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Personal Details
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Current Address
                </label>
                <input
                  type="text"
                  value={currentAddress}
                  onChange={(e) => setCurrentAddress(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Permanent Address
                </label>
                <input
                  type="text"
                  value={permanentAddress}
                  onChange={(e) => setPermanentAddress(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Education & Exam Prep */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Education &amp; Exam Preparation
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Education Level
                </label>
                <input
                  type="text"
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  placeholder="e.g. Undergraduate, Postgraduate"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  College Name
                </label>
                <input
                  type="text"
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Course
                </label>
                <input
                  type="text"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Branch
                </label>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Current Year
                </label>
                <input
                  type="text"
                  value={studyYear}
                  onChange={(e) => setStudyYear(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Graduation Year
                </label>
                <input
                  type="number"
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Exam Preparation
                </label>
                <input
                  type="text"
                  value={examPreparation}
                  onChange={(e) => setExamPreparation(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Coaching Name
                </label>
                <input
                  type="text"
                  value={coachingName}
                  onChange={(e) => setCoachingName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Parent / Guardian Details */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Parent / Guardian Details
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Father's Name
                </label>
                <input
                  type="text"
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Father's Phone
                </label>
                <input
                  type="tel"
                  value={fatherPhone}
                  onChange={(e) => setFatherPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mother's Name
                </label>
                <input
                  type="text"
                  value={motherName}
                  onChange={(e) => setMotherName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mother's Phone
                </label>
                <input
                  type="tel"
                  value={motherPhone}
                  onChange={(e) => setMotherPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Guardian's Name
                </label>
                <input
                  type="text"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Guardian's Phone
                </label>
                <input
                  type="tel"
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Parent/Guardian Permanent Address
                </label>
                <input
                  type="text"
                  value={parentPermanentAddress}
                  onChange={(e) => setParentPermanentAddress(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
            >
              {isSaving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
