import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';
import { X, UserCircle, CreditCard, ShieldCheck, Globe, CheckCircle2, RotateCcw, QrCode } from '../icons';
import type { BillingProvider } from '../../types/symmetry';
import { useSymmetryStore } from '../../state/useSymmetryStore';

export const ProfileModal: React.FC = () => {
  const {
    profileOpen,
    setProfileOpen,
    userProfile,
    updateUserProfile,
    startOtpSignIn,
    verifyOtpCode,
    signOutProfile,
    billing,
    setBillingProvider,
    updateBillingMeta,
    regenerateIdempotencyKey,
    completeLifetimePurchase,
    language,
    setLanguage,
    theme,
    toggleTheme,
    showToast,
  } = useSymmetryStore();

  const [tab, setTab] = useState<'account' | 'prefs' | 'billing'>('account');
  const [email, setEmail] = useState(userProfile.email || '');
  const [name, setName] = useState(userProfile.name === 'Guest Designer' ? '' : userProfile.name);
  const [otpInput, setOtpInput] = useState('');
  const [upiQrUrl, setUpiQrUrl] = useState<string>('');

  const effectiveUpi = (billing.upiId || '').trim();
  const upiUri = effectiveUpi
    ? `upi://pay?pa=${encodeURIComponent(effectiveUpi)}&pn=${encodeURIComponent('Symmetry Design')}&am=499&cu=INR`
    : '';

  useEffect(() => {
    if (!upiUri || billing.provider !== 'upi_direct') {
      setUpiQrUrl('');
      return;
    }
    let alive = true;
    QRCode.toDataURL(upiUri, { width: 168, margin: 1, color: { dark: '#0f172a', light: '#ffffff' } })
      .then((url) => { if (alive) setUpiQrUrl(url); })
      .catch(() => { if (alive) setUpiQrUrl(''); });
    return () => { alive = false; };
  }, [upiUri, billing.provider]);

  return (
    <AnimatePresence>
      {profileOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md p-4"
          onClick={() => setProfileOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="sym-panel w-full max-w-md max-h-[90vh] overflow-y-auto sym-scroll rounded-[26px] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCircle className="w-5 h-5 text-[#58EEFF]" />
                <div>
                  <h2 className="text-sm font-semibold">Account, Preferences & Billing</h2>
                  <p className="text-[10px] text-[#8b95a5]">Symmetry Design v3.0 · Sandbox / Local Demo Auth</p>
                </div>
              </div>
              <button
                onClick={() => setProfileOpen(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tab Bar */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-black/15">
              {([
                ['account', 'Account / OTP'],
                ['prefs', 'Preferences'],
                ['billing', 'Lifetime Pro'],
              ] as const).map(([id, lbl]) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`h-7 rounded-full text-[11px] font-medium transition ${
                    tab === id ? 'bg-[#58EEFF] text-white' : 'text-[#8b95a5]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {tab === 'account' && (
              <div className="space-y-3">
                {userProfile.verified && userProfile.signedIn ? (
                  <div className="sym-subcard rounded-2xl p-4 space-y-3 text-center">
                    <div className="w-12 h-12 mx-auto rounded-full bg-[#58EEFF] text-white flex items-center justify-center text-lg font-semibold">
                      {(userProfile.name || 'D')[0].toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{userProfile.name}</div>
                      <div className="text-[11px] text-[#8b95a5]">{userProfile.email} · {userProfile.authMethod.toUpperCase()}</div>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 h-6 rounded-full bg-emerald-500/15 text-emerald-500 text-[10.5px]">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified Account (Demo)
                    </div>
                    <button
                      onClick={signOutProfile}
                      className="w-full h-8 rounded-full bg-white/[0.08] hover:bg-rose-500/20 hover:text-rose-400 text-[11px] transition"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="sym-subcard rounded-2xl p-3 space-y-2">
                      <span className="text-[10px] uppercase tracking-wider text-[#58EEFF]">Email / OAuth 2.0 Sign-In</span>
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full name"
                        className="w-full h-8 px-3 rounded-full bg-black/15 text-[11.5px] outline-none"
                      />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full h-8 px-3 rounded-full bg-black/15 text-[11.5px] outline-none"
                      />
                      <button
                        onClick={() => startOtpSignIn(email || 'designer@symmetry.studio', name, 'email')}
                        className="w-full h-8 rounded-full bg-[#58EEFF] text-white text-[11px] font-medium active:scale-95 transition"
                      >
                        Send 6-Digit Verification OTP
                      </button>
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        {(['google', 'apple', 'github'] as const).map((p) => (
                          <button
                            key={p}
                            onClick={() => startOtpSignIn(`${p}.user@symmetry.studio`, `${p[0].toUpperCase()}${p.slice(1)} Designer`, p)}
                            className="h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-[10px] transition"
                          >
                            {p === 'github' ? 'GitHub' : p === 'apple' ? 'Apple' : 'Google'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {userProfile.pendingOtp && (
                      <div className="sym-subcard rounded-2xl p-3 space-y-2">
                        <div className="flex items-center justify-between text-[10.5px]">
                          <span className="text-[#58EEFF]">Enter 6-Digit OTP</span>
                          <span className="font-mono text-[#8b95a5]">Demo: {userProfile.pendingOtp}</span>
                        </div>
                        <div className="flex gap-2">
                          <input
                            value={otpInput}
                            onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="123456"
                            className="flex-1 h-9 px-3 rounded-full bg-black/15 font-mono text-center tracking-[0.35em] text-sm outline-none"
                          />
                          <button
                            onClick={() => verifyOtpCode(otpInput)}
                            className="px-4 h-9 rounded-full bg-[#58EEFF] text-white text-[11px] font-medium active:scale-95 transition"
                          >
                            Verify
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {tab === 'prefs' && (
              <div className="space-y-2.5 text-[11.5px]">
                <div className="sym-subcard rounded-2xl p-3 flex items-center justify-between">
                  <span className="flex items-center gap-2"><Globe className="w-4 h-4 text-[#58EEFF]" /> Language / भाषा</span>
                  <div className="flex gap-1">
                    {([['en', 'English'], ['hi', 'हिन्दी']] as const).map(([code, lbl]) => (
                      <button
                        key={code}
                        onClick={() => setLanguage(code)}
                        className={`px-3 h-7 rounded-full text-[11px] transition ${
                          language === code ? 'bg-[#58EEFF] text-white' : 'bg-black/15'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sym-subcard rounded-2xl p-3 flex items-center justify-between">
                  <span>Theme Appearance</span>
                  <button
                    onClick={toggleTheme}
                    className="px-3 h-7 rounded-full bg-[#58EEFF] text-white text-[11px]"
                  >
                    {theme === 'light' ? 'Day Glass' : 'Night Glass'}
                  </button>
                </div>

                <div className="sym-subcard rounded-2xl p-3 flex items-center justify-between">
                  <span>Default Export DPI</span>
                  <select
                    value={userProfile.defaultDpi}
                    onChange={(e) => updateUserProfile({ defaultDpi: Number(e.target.value) as 72 | 150 | 300 | 600 })}
                    className="h-7 px-2.5 rounded-full bg-black/15 font-mono text-[11px] outline-none"
                  >
                    <option value={72}>72 DPI</option>
                    <option value={150}>150 DPI</option>
                    <option value={300}>300 DPI</option>
                    <option value={600}>600 DPI</option>
                  </select>
                </div>

                <div className="sym-subcard rounded-2xl p-3 flex items-center justify-between">
                  <span>Default Color Space</span>
                  <div className="flex gap-1">
                    {(['RGB', 'CMYK'] as const).map((cs) => (
                      <button
                        key={cs}
                        onClick={() => updateUserProfile({ defaultColorSpace: cs })}
                        className={`px-3 h-7 rounded-full text-[10.5px] font-mono ${
                          userProfile.defaultColorSpace === cs ? 'bg-[#58EEFF] text-white' : 'bg-black/15'
                        }`}
                      >
                        {cs}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'billing' && (
              <div className="space-y-2.5">
                <div className="sym-subcard rounded-2xl p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-[#58EEFF]">
                      <CreditCard className="w-4 h-4" /> Lifetime One-Time Purchase
                    </span>
                    <span className="text-xs font-mono">{billing.amountLabel}</span>
                  </div>
                  <p className="text-[10.5px] text-[#8b95a5]">
                    No recurring subscription. Removes all Unity Ads (Home banner & 30-min pop-up) forever and unlocks all Pro features.
                  </p>
                  {billing.lifetimeActive && (
                    <div className="pt-1 flex items-center gap-1.5 text-emerald-500 text-[10.5px]">
                      <CheckCircle2 className="w-4 h-4" /> Active · Receipt {billing.lastReceiptId}
                    </div>
                  )}
                </div>

                <div className="sym-subcard rounded-2xl p-3 space-y-2">
                  <span className="text-[10px] uppercase tracking-wider text-[#8b95a5]">Payment Provider</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      ['upi_direct', 'Direct UPI (₹499)'],
                      ['razorpay', 'Razorpay (UPI/Card)'],
                      ['stripe', 'Stripe Global'],
                      ['apple_iap', 'Apple IAP'],
                      ['google_iap', 'Google Play IAP'],
                    ] as [BillingProvider, string][]).map(([id, lbl]) => (
                      <button
                        key={id}
                        onClick={() => setBillingProvider(id)}
                        className={`h-8 px-2 rounded-full text-[10px] transition ${
                          id === 'upi_direct' ? 'col-span-2' : ''
                        } ${billing.provider === id ? 'bg-[#58EEFF] text-white' : 'bg-white/[0.06]'}`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Direct Owner UPI QR Payment Section */}
                {billing.provider === 'upi_direct' && (
                  <div className="sym-subcard rounded-2xl p-3 space-y-2">
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#58EEFF]">
                      <QrCode className="w-3.5 h-3.5" /> Direct UPI Payment · ₹499
                    </div>
                    <input
                      value={billing.upiId || ''}
                      onChange={(e) => updateBillingMeta({ upiId: e.target.value })}
                      placeholder="Enter your UPI ID (e.g. name@okaxis)"
                      className="w-full h-8 px-3 rounded-full bg-black/15 text-[11px] font-mono outline-none"
                    />
                    {upiQrUrl ? (
                      <div className="flex flex-col items-center gap-2 py-1">
                        <img src={upiQrUrl} alt="UPI ₹499 QR Code" className="w-32 h-32 rounded-xl bg-white p-1" />
                        <div className="flex items-center gap-2">
                          <a
                            href={upiUri}
                            className="h-7 px-3 rounded-full bg-[#58EEFF] text-white text-[10px] font-medium flex items-center"
                          >
                            Pay ₹499 in UPI App
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(effectiveUpi).catch(() => {});
                              showToast(`Copied UPI ID: ${effectiveUpi}`);
                            }}
                            className="h-7 px-3 rounded-full bg-white/[0.10] text-[10px]"
                          >
                            Copy ID
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[10px] text-[#8b95a5]">
                        Apna real UPI ID upar enter karein to live scannable ₹499 QR code aur deep-link ban jayega.
                      </p>
                    )}
                    <input
                      value={billing.utrRef || ''}
                      onChange={(e) => updateBillingMeta({ utrRef: e.target.value })}
                      placeholder="UTR / Transaction ID (optional receipt ref)"
                      className="w-full h-8 px-3 rounded-full bg-black/15 text-[10.5px] font-mono outline-none"
                    />
                  </div>
                )}

                <div className="sym-subcard rounded-2xl p-3 space-y-1 text-[10px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#8b95a5]">Idempotency Key</span>
                    <button onClick={regenerateIdempotencyKey} className="text-[#58EEFF] flex items-center gap-1">
                      <RotateCcw className="w-3 h-3" /> New Key
                    </button>
                  </div>
                  <div className="font-mono break-all text-[9.5px] opacity-85">{billing.idempotencyKey}</div>
                  {billing.lastWebhookSig && (
                    <div className="pt-1 font-mono text-[9.5px] text-emerald-500">
                      Webhook Sig: {billing.lastWebhookSig}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => completeLifetimePurchase()}
                  className="w-full h-9 rounded-full bg-[#58EEFF] text-white text-[11.5px] font-medium active:scale-95 transition"
                >
                  {billing.lifetimeActive ? 'Re-Verify Purchase (Idempotent)' : `Complete One-Time Purchase · ${billing.amountLabel} (Sandbox)`}
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
