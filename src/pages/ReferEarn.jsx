// src/pages/ReferEarn.jsx
import React, { useState, useEffect } from 'react';
import { Row, Col, Modal, Form, Badge, Table, Spinner } from 'react-bootstrap';
import { motion } from 'framer-motion';
import { 
  Coins, Share2, Users, ArrowUpRight, History, 
  Wallet, CheckCircle2, Copy, Info, X, Check 
} from 'lucide-react';
import { db, auth } from '../firebase-config';
import { 
  doc, collection, addDoc, 
  query, where, onSnapshot, serverTimestamp, updateDoc 
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from '../context/ConfirmContext'; 
import { useNavigate } from 'react-router-dom';

const ReferEarn = () => {
  const { user } = useAuth();
  const { askConfirm } = useConfirm(); 
  const navigate = useNavigate();
  const [userData, setUserData] = useState({ cyberCoins: 0, referralsCount: 0 });
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [upiId, setUpiId] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState(''); 
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false); 

  // 1. Fetch User Data & History (Exactly Same Logic)
  useEffect(() => {
    if (!auth.currentUser) return;

    const userRef = doc(db, "users", auth.currentUser.uid);
    const unsubUser = onSnapshot(userRef, (doc) => {
      if (doc.exists()) {
        setUserData(doc.data());
      }
    });

    const q = query(collection(db, "transactions"), where("userId", "==", auth.currentUser.uid));
    const unsubHistory = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setHistory(docs.sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds));
      setLoading(false);
    });

    return () => { unsubUser(); unsubHistory(); };
  }, []);

  // 2. Main Withdrawal Process (Submit Button Logic)
  const handleWithdrawSubmission = async () => {
    const amountNum = Number(withdrawAmount);

    if (!withdrawAmount || amountNum < 50) {
        askConfirm("INSUFFICIENT CREDITS", "Minimum 50 CC (₹5) withdrawal required.", () => {}, 'warning');
        return;
    }

    if (amountNum > userData.cyberCoins) {
        askConfirm("INSUFFICIENT BALANCE", "Aapke paas itne coins nahi hain!", () => {}, 'danger');
        return;
    }
    
    if (!upiId.includes('@')) {
        askConfirm("INVALID PROTOCOL", "Please enter a valid UPI ID to proceed.", () => {}, 'danger');
        return;
    }

    askConfirm("INITIATE TRANSFER", `Confirm transfer of ${amountNum} CC (₹${amountNum / 10})?`, async () => {
        setWithdrawLoading(true);
        try {
          await addDoc(collection(db, "transactions"), {
            userId: auth.currentUser.uid,
            userEmail: auth.currentUser.email,
            amount: amountNum / 10,
            coinsSpent: amountNum,
            upiId: upiId,
            status: "Pending",
            type: "Withdrawal",
            createdAt: serverTimestamp()
          });

          const userRef = doc(db, "users", auth.currentUser.uid);
          await updateDoc(userRef, { 
            cyberCoins: userData.cyberCoins - amountNum 
          });

          setMessage(`SUCCESS! ₹${amountNum / 10} 30 min ke andar mil jayenge. ⚡`);
          setTimeout(() => {
            setShowWithdrawModal(false);
            setMessage('');
            setUpiId('');
            setWithdrawAmount('');
          }, 3000);
        } catch (err) {
          console.error(err);
        } finally {
          setWithdrawLoading(false);
        }
    });
  };

  const copyLink = () => {
    const link = `${window.location.origin}/auth?ref=${auth.currentUser.uid}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="refer-earn-wrapper">
      <div className="refer-earn-backdrop d-md-none" onClick={() => navigate(-1)}></div>

      <motion.div 
        initial={{ y: "100%", opacity: 0 }} 
        animate={{ y: 0, opacity: 1 }} 
        transition={{ type: "spring", damping: 30, stiffness: 200 }}
        className="refer-earn-main-container"
      >
        <div className="sheet-header d-md-none">
            <div className="drag-handle"></div>
            <button className="close-sheet-btn" onClick={() => navigate(-1)}>
                <X size={24} />
            </button>
        </div>

        <div className="container p-4 p-md-5">
          <div className="text-center mb-5">
            <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }}>
              <Coins size={60} color="var(--gold-solid)" className="mb-2" />
            </motion.div>
            <h1 className="heading-tracking text-white m-0">CYBER <span className="text-luxury-gold">COINS</span></h1>
            <p className="text-muted small">Invite operatives. Earn rewards. Secure the vault.</p>
          </div>

          <Row className="g-4 mb-5">
            <Col lg={4} md={5} xs={12}>
              <div className="card-premium-dark p-4 text-center border-gold-glow position-relative overflow-hidden h-100">
                <div className="bg-gold-faded-radial"></div>
                <span className="subtext-tracking text-muted extra-small">TOTAL CREDITS</span>
                <h1 className="text-white my-3 heading-tracking" style={{fontSize: '3rem'}}>
                  {userData.cyberCoins || 0} <small style={{fontSize: '1rem'}} className="text-luxury-gold">CC</small>
                </h1>
                <p className="text-success small mb-4">Value: ₹{(userData.cyberCoins || 0) / 10}</p>
                
                {/* FIXED BUTTON: Yeh ab modal kholega */}
                <button 
                  className="btn-gold-solid w-100 py-3 d-flex align-items-center justify-content-center gap-2" 
                  onClick={() => setShowWithdrawModal(true)}
                >
                  <Wallet size={18} /> WITHDRAW NOW
                </button>
              </div>
            </Col>

            <Col lg={8} md={7} xs={12}>
              <div className="card-premium-dark p-4 h-100 d-flex flex-column justify-content-between">
                <Row className="g-3 mb-4">
                  <Col xs={6}>
                    <div className="p-3 bg-black rounded border-gold-thin text-center">
                        <Users size={24} className="text-luxury-gold mb-2" />
                        <h3 className="m-0 text-white">{userData.referralsCount || 0}</h3>
                        <span className="extra-small text-muted">REFERS</span>
                    </div>
                  </Col>
                  <Col xs={6}>
                    <div className="p-3 bg-black rounded border-gold-thin text-center">
                        <ArrowUpRight size={24} className="text-success mb-2" />
                        <h3 className="m-0 text-white">₹{(userData.totalEarned || 0)}</h3>
                        <span className="extra-small text-muted">EARNED</span>
                    </div>
                  </Col>
                </Row>

                <div className="referral-box p-3 bg-black rounded border-dashed">
                  <span className="extra-small text-muted d-block mb-2">YOUR UNIQUE REFERRAL LINK</span>
                  <div className="d-flex align-items-center gap-2">
                    <div className="link-display flex-grow-1 overflow-hidden">
                      <code className="text-luxury-gold small text-truncate d-block">
                        {`${window.location.origin}/auth?ref=${auth.currentUser?.uid}`}
                      </code>
                    </div>
                    <button className={`btn-copy-advanced ${copied ? 'copied' : ''}`} onClick={copyLink}>
                      {copied ? <Check size={18} /> : <Copy size={18} />}
                      <span className="ms-2 d-none d-sm-inline">{copied ? 'COPIED' : 'COPY'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </Col>
          </Row>

          {/* Logs and Protocols (Exact Same) */}
          <div className="card-premium-dark p-4 mb-4 border-info-faint">
            <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-white-faint">
              <Info size={18} className="text-info" />
              <span className="m-0 text-white heading-tracking">SYSTEM PROTOCOLS</span>
            </div>
            <ul className="text-muted small ps-3 mb-0">
              <li className="mb-2">1 Referral Activation = <span className="text-white">100 Cyber Coins (₹10)</span>.</li>
              <li className="mb-2">10 Coins = <span className="text-white">₹1 INR</span>. Min withdrawal: <span className="text-white">₹5 (50 CC)</span>.</li>
              <li>Withdrawals are settled within <span className="text-white">30 Minutes</span> via UPI.</li>
            </ul>
          </div>

          <div className="card-premium-dark p-4">
            <div className="d-flex align-items-center gap-2 mb-4">
              <History size={20} className="text-luxury-gold" />
              <h5 className="m-0 text-white heading-tracking">TRANSACTION LOGS</h5>
            </div>
            <div className="table-responsive">
              <Table variant="dark" className="custom-cyber-table">
                <thead>
                  <tr>
                    <th>TYPE</th>
                    <th>AMOUNT</th>
                    <th>STATUS</th>
                    <th className="d-none d-md-table-cell">DATE</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((tx) => (
                    <tr key={tx.id}>
                      <td className="small">{tx.type}</td>
                      <td className="text-luxury-gold">₹{tx.amount}</td>
                      <td>
                        <Badge bg={tx.status === 'Success' ? 'success' : tx.status === 'Pending' ? 'warning' : 'danger'} className="extra-small">
                          {tx.status.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="text-muted extra-small d-none d-md-table-cell">
                        {new Date(tx.createdAt?.seconds * 1000).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                  {!loading && history.length === 0 && (
                    <tr><td colSpan="4" className="text-center text-muted py-5 small">No transaction logs found.</td></tr>
                  )}
                </tbody>
              </Table>
            </div>
          </div>
        </div>
      </motion.div>

      {/* --- WITHDRAWAL MODAL --- */}
      <Modal show={showWithdrawModal} onHide={() => setShowWithdrawModal(false)} centered contentClassName="bg-transparent border-0">
        <div className="card-premium-dark p-4 border-gold-glow">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h6 className="text-white m-0 heading-tracking">VAULT WITHDRAWAL</h6>
            <X size={20} className="text-muted cursor-pointer" onClick={() => setShowWithdrawModal(false)} />
          </div>
          {message ? (
            <div className="text-center py-4">
              <CheckCircle2 size={40} className="text-success mb-3" />
              <p className="text-white extra-small">{message}</p>
            </div>
          ) : (
            <>
              <Form.Group className="mb-3">
                <Form.Label className="extra-small text-muted mb-2">AMOUNT TO WITHDRAW (CC)</Form.Label>
                <Form.Control 
                  type="number"
                  className="bg-black text-white border-gold-thin p-3 shadow-none extra-small" 
                  placeholder="Min 50 CC"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                />
                <div className="mt-1 d-flex justify-content-between">
                   <span className="text-muted" style={{fontSize: '0.6rem'}}>Available: {userData.cyberCoins} CC</span>
                   {withdrawAmount && <span className="text-luxury-gold" style={{fontSize: '0.6rem'}}>You get: ₹{Number(withdrawAmount) / 10}</span>}
                </div>
              </Form.Group>

              <Form.Group className="mb-4">
                <Form.Label className="extra-small text-muted mb-2">TARGET UPI ID</Form.Label>
                <Form.Control 
                  className="bg-black text-white border-gold-thin p-3 shadow-none extra-small" 
                  placeholder="e.g. name@upi"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                />
              </Form.Group>

              <button className="btn-gold-solid w-100 py-3" onClick={handleWithdrawSubmission} disabled={withdrawLoading}>
                {withdrawLoading ? <Spinner size="sm" /> : "CONFIRM TRANSFER"}
              </button>
            </>
          )}
        </div>
      </Modal>

      <style>{`
        .refer-earn-wrapper { min-height: 100vh; background: #000; position: relative; }
        @media (min-width: 768px) { .refer-earn-main-container { padding-top: 20px; } }
        @media (max-width: 767px) {
            .refer-earn-wrapper { position: fixed; top: 0; left: 0; width: 100%; height: 100%; z-index: 2000; }
            .refer-earn-backdrop { position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); backdrop-filter: blur(5px); }
            .refer-earn-main-container { 
                position: absolute; bottom: 0; left: 0; width: 100%; height: 90vh; 
                background: #050505; border-top: 2px solid var(--gold-solid); 
                border-top-left-radius: 30px; border-top-right-radius: 30px; 
                overflow-y: auto; z-index: 2001;
            }
            .sheet-header { position: sticky; top: 0; background: #050505; padding: 15px; display: flex; justify-content: center; align-items: center; z-index: 10; border-bottom: 1px solid rgba(255,255,255,0.05); }
            .drag-handle { width: 40px; height: 4px; background: rgba(255,255,255,0.2); border-radius: 10px; }
            .close-sheet-btn { position: absolute; right: 20px; background: none; border: none; color: #666; }
        }
        .bg-gold-faded-radial { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 250px; height: 250px; background: radial-gradient(circle, rgba(212, 175, 55, 0.08) 0%, transparent 70%); z-index: 0; }
        .link-display { background: rgba(255,255,255,0.03); padding: 12px; border-radius: 8px; border: 1px solid rgba(212, 175, 55, 0.1); }
        .btn-copy-advanced { background: var(--gold-solid); color: #000; border: none; padding: 10px 15px; border-radius: 8px; font-weight: 800; font-size: 0.75rem; display: flex; align-items: center; transition: 0.3s; }
        .btn-copy-advanced.copied { background: #10b981; color: #fff; }
        .border-gold-glow { border: 1px solid rgba(212, 175, 55, 0.3); box-shadow: 0 0 30px rgba(212, 175, 55, 0.05); }
        .custom-cyber-table th { color: var(--gold-solid); font-size: 0.7rem; border-bottom: 1px solid rgba(255,255,255,0.05) !important; }
        .extra-small { font-size: 0.65rem !important; letter-spacing: 1px; }
      `}</style>
    </div>
  );
};

export default ReferEarn;