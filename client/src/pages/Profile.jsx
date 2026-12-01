import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FaCamera, FaHandshake, FaTicketAlt, FaTrash } from "react-icons/fa";
import { useAuth } from "../context/auth-context";
import { useToast } from "../context/toast-context";
import defaultProfileImage from "../assets/default.jpg";

const Profile = () => {
  const { user, loading, persistSession, token } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [savingImage, setSavingImage] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      setPreviewImage(user.profileImage || defaultProfileImage);
    }
  }, [user, loading]);

  if (loading || !user) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
      </div>
    );
  }

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPreviewImage(reader.result);
    reader.readAsDataURL(file);
  };

  const saveProfileImage = async () => {
    if (!selectedFile) return;
    setSavingImage(true);
    try {
      const authToken = token || localStorage.getItem("authToken");
      const formData = new FormData();
      formData.append("image", selectedFile);

      const uploadRes = await fetch(`${process.env.BACKEND}/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${authToken}` },
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok || !uploadData.imageUrl) {
        throw new Error(uploadData.error || "Failed to upload image");
      }

      const saveRes = await fetch(`${process.env.BACKEND}/profile-image`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ imageUrl: uploadData.imageUrl }),
      });
      const saveData = await saveRes.json();
      if (!saveRes.ok) throw new Error(saveData.error || "Failed to save image");

      persistSession(
        saveData.user || { ...user, profileImage: uploadData.imageUrl },
        authToken
      );
      setSelectedFile(null);
      toast.success("Profile photo updated!");
    } catch (err) {
      toast.error(err.message || "Could not update profile photo");
    } finally {
      setSavingImage(false);
    }
  };

  const handleRemoveImage = async () => {
    setSavingImage(true);
    try {
      const authToken = token || localStorage.getItem("authToken");
      const res = await fetch(`${process.env.BACKEND}/profile-image`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ imageUrl: null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to remove image");

      persistSession(
        data.user || { ...user, profileImage: null },
        authToken
      );
      setPreviewImage(defaultProfileImage);
      setSelectedFile(null);
      toast.success("Profile photo removed.");
    } catch (err) {
      toast.error(err.message || "Could not remove photo");
    } finally {
      setSavingImage(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
      <div className="glass-panel rounded-3xl p-8 space-y-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
              Account Settings
            </p>
            <h1 className="text-2xl font-bold text-white mt-0.5">My Profile</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-mono uppercase bg-white/5 text-zinc-300 border border-white/10">
              {user.authProvider || "sso"}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-mono uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              {user.role || "customer"}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center gap-4 py-2">
          <div className="w-28 h-28 rounded-full overflow-hidden border-2 border-emerald-400/60 shadow-[0_0_25px_rgba(16,185,129,0.3)]">
            <img
              src={previewImage || defaultProfileImage}
              alt={user.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex gap-2.5">
            {selectedFile ? (
              <button
                type="button"
                onClick={saveProfileImage}
                disabled={savingImage}
                className="btn-primary py-2 text-xs"
              >
                {savingImage ? "Uploading..." : "Save Photo"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary py-2 text-xs"
              >
                <FaCamera /> Change Photo
              </button>
            )}
            {(user.profileImage || selectedFile) && (
              <button
                type="button"
                onClick={handleRemoveImage}
                disabled={savingImage}
                className="btn-danger py-2 text-xs"
              >
                <FaTrash /> Remove
              </button>
            )}
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageChange}
            className="hidden"
            accept="image/png,image/jpeg"
          />
        </div>

        <div className="space-y-4">
          <div>
            <p className="field-label">Full Name</p>
            <div className="field-input bg-[#070c0a] text-zinc-200">
              {user.name}
            </div>
          </div>
          <div>
            <p className="field-label">Email Address</p>
            <div className="field-input bg-[#070c0a] text-zinc-200">
              {user.email}
            </div>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => navigate("/mybookings")}
            className="btn-secondary flex-1"
          >
            <FaTicketAlt /> My Tickets
          </button>
          <button
            type="button"
            onClick={() => navigate("/owner")}
            className="btn-primary flex-1"
          >
            <FaHandshake />
            {user.role === "owner" || user.role === "admin"
              ? "Partner Hub"
              : "Host Shows"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Profile;
