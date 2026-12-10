import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import reportService from '../../services/reportService.js';
import { getError } from '../../utils/helpers.js';

export default function ReportButton({ targetType, targetId, label = 'Report' }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [sent, setSent] = useState(false);

  const submit = async () => {
    if (!user) { nav('/auth/login'); return; }
    const reason = window.prompt(
      'Why are you reporting this? (spam, abuse, false information, etc.)',
    );
    if (!reason || !reason.trim()) return;
    try {
      await reportService.create({
        target_type: targetType,
        target_id: targetId,
        reason: reason.trim(),
      });
      setSent(true);
      alert('Report submitted. Thank you for helping keep the community safe.');
    } catch (e) {
      alert(getError(e, 'Could not submit report'));
    }
  };

  return (
    <button type="button" className="btn btn-secondary btn-sm"
      onClick={submit} disabled={sent}>
      {sent ? '🚩 Reported' : `🚩 ${label}`}
    </button>
  );
}
