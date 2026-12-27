import React, { useState } from 'react';
import { X, Copy, Check, Upload, CreditCard, CheckCircle2, AlertCircle } from 'lucide-react';
import { readAndCompressImageFile } from '../utils/siteSettings';
import { DatabaseService } from '../services/databaseService';

export default function MemberFeePaymentModal({
  currentUser,
  paymentQrConfig = {},
  onClose,
  onSubmitted
}) {
  const amountDue = currentUser?.feeDueAmount || paymentQrConfig?.feeAmountINR || '₹ 6,500';
  const upiId = paymentQrConfig?.upiId || 'jcitirupatiinnovations@sbi';
  const payeeName = paymentQrConfig?.payeeName || 'JCI Tirupati Innovations';
  const qrImage = paymentQrConfig?.qrImageDataUrl || '';

  const [utr, setUtr] = useState(currentUser?.paymentProof?.utr || '');
  const [paidDate, setPaidDate] = useState(
    currentUser?.paymentProof?.paidDate || new Date().toISOString().slice(0, 10)
  );
  const [receiptImage, setReceiptImage] = useState(currentUser?.paymentProof?.receiptImage || '');
  const [fileName, setFileName] = useState(currentUser?.paymentProof?.fileName || '');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleUploadReceipt = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImageFile(file, 900, false);
      setReceiptImage(dataUrl);
      setFileName(file.name);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err.message || 'Could not process screenshot.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!receiptImage && !utr.trim()) {
      setErrorMsg('Please upload your payment screenshot or enter the UTR / Transaction reference number.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await DatabaseService.memberNotifyAction({
        action: 'submit_payment_proof',
        memberId: currentUser.id,
        paymentProof: {
          receiptImage,
          fileName: fileName || 'payment_receipt.jpg',
          utr: utr.trim(),
          paidDate,
          feeAmount: amountDue
        }
      });
      if (res?.ok && res.data?.member) {
        onSubmitted?.(res.data.member, res.data.users);
        onClose();
      } else {
        setErrorMsg(res?.error || 'Could not submit payment proof. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1350,
        background: 'rgba(6, 18, 44, 0.72)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#ffffff',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '500px',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '24px',
          boxShadow: '0 24px 60px rgba(0,0,0,0.3)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#fef3c7', color: '#b45309', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CreditCard size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>
                Membership Fee Payment
              </h3>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                {payeeName} • {amountDue}
              </div>
            </div>
          </div>
          <button type="button" onClick={onClose} style={{ background: '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer' }}>
            <X size={16} />
          </button>
        </div>

        {(currentUser?.feeReminderNote || currentUser?.feeDueDate) && (
          <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: '12px', padding: '10px 14px', fontSize: '0.8rem', color: '#92400e', marginBottom: '14px' }}>
            {currentUser.feeDueDate && <div><strong>Due Date:</strong> {currentUser.feeDueDate}</div>}
            {currentUser.feeReminderNote && <div>{currentUser.feeReminderNote}</div>}
          </div>
        )}

        {/* Payment QR & UPI */}
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px', textAlign: 'center', marginBottom: '16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase', marginBottom: '8px' }}>
            Scan Chapter QR to Pay {amountDue}
          </div>
          {qrImage ? (
            <img
              src={qrImage}
              alt="Chapter Payment QR"
              style={{ maxWidth: '200px', maxHeight: '200px', borderRadius: '12px', border: '1px solid #cbd5e1', background: '#ffffff', padding: '6px', margin: '0 auto 10px', display: 'block' }}
            />
          ) : (
            <div style={{ padding: '18px', fontSize: '0.78rem', color: '#64748b', border: '1px dashed #cbd5e1', borderRadius: '10px', marginBottom: '10px' }}>
              Pay using the UPI ID below
            </div>
          )}

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '6px 12px' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0f172a' }}>{upiId}</span>
            <button
              type="button"
              onClick={handleCopyUpi}
              style={{ background: copiedUpi ? '#dcfce7' : '#eff6ff', color: copiedUpi ? '#166534' : '#005696', border: 'none', borderRadius: '6px', padding: '4px 8px', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              {copiedUpi ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '10px', padding: '9px 12px', fontSize: '0.78rem', fontWeight: '600', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <AlertCircle size={14} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>
                UTR / Transaction Ref
              </label>
              <input
                type="text"
                value={utr}
                onChange={(e) => setUtr(e.target.value)}
                placeholder="e.g. 432189076512"
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>
                Payment Date
              </label>
              <input
                type="date"
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
              />
            </div>
          </div>

          <div style={{ background: '#f0f9ff', border: '1.5px dashed #38bdf8', borderRadius: '12px', padding: '12px', textAlign: 'center' }}>
            <label style={{ color: '#0369a1', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Upload size={15} />
              <span>{receiptImage ? 'Replace Payment Screenshot' : 'Upload Payment Screenshot / Receipt'}</span>
              <input type="file" accept="image/*" onChange={handleUploadReceipt} style={{ display: 'none' }} />
            </label>
            {receiptImage && (
              <div style={{ marginTop: '10px' }}>
                <img src={receiptImage} alt="Payment receipt" style={{ maxHeight: '140px', maxWidth: '100%', borderRadius: '8px', border: '1px solid #bae6fd' }} />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
            <button type="button" onClick={onClose} style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '10px', borderRadius: '10px', fontSize: '0.82rem', fontWeight: '600', cursor: 'pointer' }}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                flex: 1.6,
                background: '#10b981',
                border: 'none',
                color: '#ffffff',
                padding: '10px',
                borderRadius: '10px',
                fontSize: '0.84rem',
                fontWeight: '800',
                cursor: submitting ? 'wait' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <CheckCircle2 size={16} />
              <span>{submitting ? 'Submitting...' : 'Submit Payment Proof'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
