// src/pages/Admin/ReferralTransactions.jsx
import React, { useState, useEffect } from 'react';
import { Row, Col, Table, Badge, Modal, Form, Spinner } from 'react-bootstrap';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  History, CheckCircle, XCircle, Clock, Search, 
  Coins, User, ArrowUpRight, ShieldCheck, Send,
  ChevronDown, X, UserCheck, AlertOctagon
} from 'lucide-react';
import { db } from '../../firebase-config';
import { 
  collection, query, onSnapshot, doc, 
  updateDoc, increment, getDoc, addDoc, serverTimestamp 
} from 'firebase/firestore';
import { useConfirm } from '../../context/ConfirmContext';

const ReferralTransactions = () => {
  const { askConfirm } = useConfirm();
  const [requests, setRequests] = useState([]);
  const [usersList, setUsersList] = useState([]); // User List for Dropdown
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Free Coins Modal State
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [giftData, setGiftData] = useState({ userId: '', amount: '', userEmail: '' });
  const [giftLoading, setGiftLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false); // Custom Dropdown Toggle
  const [userSearch, setUserSearch] = useState(''); // Search inside dropdown

  // 1. Fetch All Data
  useEffect(() => {
    // Fetch Transactions
    const q = query(collection(db, "transactions"));
    const unsub = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setRequests(docs.sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds));
      setLoading(false);
    });

    // Fetch Users for Dropdown
    const userUnsub = onSnapshot(collection(db, "users"), (snapshot) => {
      const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setUsersList(list);
    });

    return () => { unsub(); userUnsub(); };
  }, []);

  // 2. Update Transaction Status (Old Logic Intact)
  const updateStatus = async (id, newStatus) => {
    askConfirm(
      "SECURITY OVERRIDE", 
      `Confirm status update to: ${newStatus.toUpperCase()}?`,
      async () => {
        try {
          const txRef = doc(db, "transactions", id);
          await updateDoc(txRef, { status: newStatus });
        } catch (err) { console.error(err); }
      },
      newStatus === 'Success' ? 'success' : 'danger'
    );
  };

  // 3. Gift Free Coins Logic (Old Logic Intact)
  const handleGiftCoins = async () => {
    if (!giftData.userId || !giftData.amount) {
        askConfirm("FIELD ERROR", "Please select an operative and enter amount.", () => {}, 'warning');
        return;
    }
    
    setGiftLoading(true);
    try {
      const userRef = doc(db, "users", giftData.userId);
      await updateDoc(userRef, {
        cyberCoins: increment(Number(giftData.amount))
      });

      await addDoc(collection(db, "transactions"), {
        userId: giftData.userId,
        amount: giftData.amount / 10,
        coinsSpent: giftData.amount,
        type: "System Reward",
        status: "Success",
        createdAt: serverTimestamp()
      });

      askConfirm("PROTOCOL COMPLETE", "Credits have been dispatched successfully.", () => {
        setShowGiftModal(false);
        setGiftData({ userId: '', amount: '', userEmail: '' });
      }, 'success');

    } catch (err) {
      console.error(err);
      askConfirm("SYSTEM BREACH", "Failed to dispatch credits.", () => {}, 'danger');
    } finally {
      setGiftLoading(false);
    }
  };

  const filteredRequests = requests.filter(r => 
    r.userId.toLowerCase().includes(searchTerm.toLowerCase()) || 
    r.upiId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredUsers = usersList.filter(u => 
    u.email?.toLowerCase().includes(userSearch.toLowerCase()) || 
    u.fullName?.toLowerCase().includes(userSearch.toLowerCase())
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-2 p-md-4">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3 mt-5 mt-md-0">
        <div>
          <h2 className="heading-tracking text-white m-0" style={{fontSize: '1.2rem'}}>REVENUE <span className="text-luxury-gold">TERMINAL</span></h2>
          <p className="text-muted extra-small">MONITORING FINANCIAL FLUX & DISTRIBUTIONS</p>
        </div>
        <button className="btn-gold-solid py-2 px-3 extra-small" onClick={() => setShowGiftModal(true)}>
          <Send size={14} className="me-2" /> GIFT CYBER COINS
        </button>
      </div>

      {/* Search Bar */}
      <div className="card-premium-dark p-2 mb-4">
        <div className="d-flex align-items-center gap-3 bg-black rounded px-3 border-gold-thin">
          <Search size={16} className="text-muted" />
          <input 
            type="text" 
            className="bg-transparent border-0 text-white w-100 py-2 shadow-none extra-small" 
            placeholder="SEARCH BY OPERATIVE ID OR UPI..."
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Desktop Table */}
      <div className="card-premium-dark p-0 overflow-hidden d-none d-md-block">
        <Table variant="dark" hover className="m-0 custom-admin-table">
          <thead>
            <tr>
              <th>OPERATIVE</th>
              <th>UPI TARGET</th>
              <th>AMOUNT</th>
              <th>STATUS</th>
              <th>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {filteredRequests.map((req) => (
              <tr key={req.id}>
                <td className="extra-small text-muted">{req.userId.slice(0, 15)}...</td>
                <td className="text-info extra-small">{req.upiId || 'SYSTEM'}</td>
                <td className="text-luxury-gold heading-tracking">₹{req.amount}</td>
                <td>
                  <Badge className="extra-small" bg={req.status === 'Success' ? 'success' : req.status === 'Pending' ? 'warning' : 'danger'}>
                    {req.status.toUpperCase()}
                  </Badge>
                </td>
                <td>
                  {req.status === 'Pending' && (
                    <div className="d-flex gap-2">
                      <button className="btn-action success" onClick={() => updateStatus(req.id, 'Success')}><CheckCircle size={16} /></button>
                      <button className="btn-action danger" onClick={() => updateStatus(req.id, 'Rejected')}><XCircle size={16} /></button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      {/* Mobile Card View (Responsive Table) */}
      <div className="d-md-none d-flex flex-column gap-3 mb-5">
        {filteredRequests.map((req) => (
            <div key={req.id} className="card-premium-dark p-3 border-gold-thin">
                <div className="d-flex justify-content-between align-items-start mb-3 border-bottom border-white-faint pb-2">
                    <div className="d-flex align-items-center gap-2">
                        <div className="p-2 bg-gold-faded rounded-circle"><User size={14} className="text-luxury-gold" /></div>
                        <div>
                            <p className="m-0 text-white extra-small fw-bold">{req.userId.slice(0,12)}...</p>
                            <p className="m-0 text-muted" style={{fontSize: '0.55rem'}}>ID: {req.id.slice(0,8)}</p>
                        </div>
                    </div>
                    <Badge className="extra-small" bg={req.status === 'Success' ? 'success' : req.status === 'Pending' ? 'warning' : 'danger'}>
                        {req.status}
                    </Badge>
                </div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <div>
                        <p className="m-0 text-muted extra-small">UPI TARGET</p>
                        <p className="m-0 text-info extra-small">{req.upiId || 'SYSTEM_REWARD'}</p>
                    </div>
                    <div className="text-end">
                        <p className="m-0 text-muted extra-small">AMOUNT</p>
                        <p className="m-0 text-luxury-gold heading-tracking h6">₹{req.amount}</p>
                    </div>
                </div>
                {req.status === 'Pending' && (
                    <div className="d-flex gap-2 pt-2 border-top border-white-faint">
                        <button className="btn-gold-solid flex-fill py-2 extra-small" onClick={() => updateStatus(req.id, 'Success')}>APPROVE</button>
                        <button className="btn-dark-outline flex-fill py-2 extra-small text-danger" onClick={() => updateStatus(req.id, 'Rejected')}>REJECT</button>
                    </div>
                )}
            </div>
        ))}
      </div>

      {loading && <div className="text-center py-5"><Spinner animation="border" variant="warning" /></div>}

      {/* Advanced Gift Modal */}
      <Modal show={showGiftModal} onHide={() => setShowGiftModal(false)} centered contentClassName="bg-transparent border-0 px-3">
        <div className="card-premium-dark p-4 border-gold-glow position-relative overflow-hidden">
          <div className="modal-glow-bg"></div>
          <div className="d-flex justify-content-between align-items-center mb-4 border-bottom border-white-faint pb-3">
             <div className="d-flex align-items-center gap-2">
                <Coins size={20} className="text-luxury-gold" />
                <h6 className="text-white m-0 heading-tracking">DISPATCH CREDITS</h6>
             </div>
             <X size={20} className="text-muted cursor-pointer hover-gold" onClick={() => setShowGiftModal(false)} />
          </div>

          {/* Custom Dropdown for User Selection */}
          <div className="mb-4 position-relative">
            <Form.Label className="extra-small text-muted mb-2">TARGET OPERATIVE</Form.Label>
            <div 
              className="bg-black text-white border-gold-thin p-3 rounded d-flex justify-content-between align-items-center cursor-pointer"
              onClick={() => setShowDropdown(!showDropdown)}
            >
              <span className="extra-small">{giftData.userEmail || "SELECT OPERATIVE..."}</span>
              <ChevronDown size={18} className={`text-luxury-gold transition-smooth ${showDropdown ? 'rotate-180' : ''}`} />
            </div>

            <AnimatePresence>
              {showDropdown && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                  className="custom-dropdown-list shadow-lg"
                >
                  <div className="p-2 border-bottom border-white-faint">
                    <input 
                      type="text" className="dropdown-search" placeholder="Search operative..." 
                      onChange={(e) => setUserSearch(e.target.value)} autoFocus
                    />
                  </div>
                  <div className="dropdown-items-scroll">
                    {filteredUsers.map(u => (
                      <div 
                        key={u.id} className="dropdown-item-cyber"
                        onClick={() => {
                          setGiftData({ ...giftData, userId: u.id, userEmail: u.email });
                          setShowDropdown(false);
                        }}
                      >
                        <p className="m-0 extra-small fw-bold text-white">{u.fullName || 'NO_NAME'}</p>
                        <p className="m-0 extra-small text-muted">{u.email}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Form.Group className="mb-4">
            <Form.Label className="extra-small text-muted mb-2">CREDIT AMOUNT (CC)</Form.Label>
            <Form.Control 
              type="number" className="bg-black text-white border-gold-thin p-3 shadow-none extra-small" 
              placeholder="e.g. 1000" value={giftData.amount}
              onChange={(e) => setGiftData({...giftData, amount: e.target.value})}
            />
          </Form.Group>

          <button className="btn-gold-solid w-100 py-3 extra-small" onClick={handleGiftCoins} disabled={giftLoading}>
            {giftLoading ? <Spinner size="sm" /> : "EXECUTE DISPATCH PROTOCOL"}
          </button>
        </div>
      </Modal>

      <style>{`
        .custom-admin-table th { background: rgba(212, 175, 55, 0.05); color: var(--gold-solid); font-size: 0.65rem; letter-spacing: 1.5px; padding: 20px; text-transform: uppercase; }
        .custom-admin-table td { padding: 18px 20px; vertical-align: middle; border-bottom: 1px solid rgba(255,255,255,0.03); }
        .btn-action { border: none; background: rgba(255,255,255,0.03); color: #666; padding: 10px; border-radius: 8px; transition: 0.3s; }
        .btn-action:hover { transform: scale(1.1); }
        .btn-action.success:hover { color: #10b981; background: rgba(16, 185, 129, 0.1); }
        .btn-action.danger:hover { color: #ef4444; background: rgba(239, 68, 68, 0.1); }
        
        /* Dropdown Styles */
        .custom-dropdown-list { position: absolute; top: 100%; left: 0; width: 100%; background: #0a0a0a; border: 1px solid var(--gold-solid); border-radius: 12px; z-index: 100; margin-top: 5px; }
        .dropdown-search { background: #000; border: none; color: white; width: 100%; padding: 10px; font-size: 0.7rem; border-radius: 5px; }
        .dropdown-items-scroll { max-height: 200px; overflow-y: auto; }
        .dropdown-item-cyber { padding: 12px 15px; cursor: pointer; border-bottom: 1px solid rgba(255,255,255,0.03); transition: 0.2s; }
        .dropdown-item-cyber:hover { background: rgba(212, 175, 55, 0.1); }
        
        .modal-glow-bg { position: absolute; top: -50%; left: -50%; width: 200%; height: 200%; background: radial-gradient(circle, rgba(212,175,55,0.05) 0%, transparent 70%); pointer-events: none; }
        .border-gold-glow { border: 1px solid rgba(212, 175, 55, 0.4); box-shadow: 0 0 40px rgba(0,0,0,1); }
        .extra-small { font-size: 0.65rem !important; letter-spacing: 1px; }
        .rotate-180 { transform: rotate(180deg); }
        .border-white-faint { border-color: rgba(255,255,255,0.05) !important; }
      `}</style>
    </motion.div>
  );
};

export default ReferralTransactions;