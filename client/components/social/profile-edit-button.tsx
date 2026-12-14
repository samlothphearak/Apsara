import { Sparkles } from "lucide-react";

type ProfileEditButtonProps = {
  onClick: () => void;
};

export default function ProfileEditButton({ onClick }: ProfileEditButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-5 py-2.5 text-sm font-semibold text-amber-300 shadow-[0_4px_20px_rgba(245,158,11,0.15)] transition hover:border-amber-400 hover:bg-amber-500/20"
    >
      <Sparkles size={15} className="text-amber-400" />
      Edit profile
    </button>
  );
}
