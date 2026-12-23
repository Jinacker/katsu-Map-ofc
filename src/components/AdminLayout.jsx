import React, { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import './AdminLayout.css';
import { clearAdminToken } from '../utils/adminAuth';
import apiClient from '../api/axios';

export const UnrepliedMessageCountContext = createContext(null);

const AdminLayout = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [unrepliedCount, setUnrepliedCount] = useState(0);
  const [pendingPlacesCount, setPendingPlacesCount] = useState(0);
  const messageCountVersionRef = useRef(0);
  const updateUnrepliedCount = useCallback((count) => {
    messageCountVersionRef.current += 1;
    setUnrepliedCount(count);
  }, []);

  useEffect(() => {
    let active = true;
    const version = messageCountVersionRef.current;
    apiClient.get('/api/v1/messages/admin/all')
      .then(res => {
        // 답변 후 갱신한 숫자를 늦게 도착한 최초 조회가 덮어쓰지 않도록 한다.
        if (!active || messageCountVersionRef.current !== version) return;
        const msgs = res.data?.data ?? [];
        setUnrepliedCount(msgs.filter(m => !m.reply).length);
      })
      .catch(() => {});
    // 미등록 가게 승인 대기 건수 (total만 필요해서 limit=1)
    apiClient.get('/api/v1/admin/tasting-notes', { params: { pending: 'true', page: 1, limit: 1 } })
      .then(res => {
        if (!active) return;
        setPendingPlacesCount(res.data?.data?.total ?? 0);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const handleLogout = () => {
    clearAdminToken();
    navigate('/login');
  };

  const menuItems = [
    {
      path: '/',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" />
          <rect x="14" y="3" width="7" height="7" />
          <rect x="14" y="14" width="7" height="7" />
          <rect x="3" y="14" width="7" height="7" />
        </svg>
      ),
      label: '대시보드'
    },
    {
      path: '/messages',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
      label: '문의 관리'
    },
    {
      path: '/notices',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
      ),
      label: '공지사항 관리'
    },
    {
      path: '/restaurants',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      ),
      label: '맛집 관리'
    },
    {
      path: '/japan-restaurants',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18" />
          <path d="M12 3a15 15 0 0 1 0 18" />
          <path d="M12 3a15 15 0 0 0 0 18" />
        </svg>
      ),
      label: '일본 맛집 관리'
    },
    {
      path: '/pending-places',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <line x1="12" y1="7" x2="12" y2="11" />
          <line x1="12" y1="14" x2="12.01" y2="14" />
        </svg>
      ),
      label: '미등록 가게'
    },
    {
      path: '/grade-votes',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      ),
      label: '가게 리서치'
    },
    {
      path: '/users',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
      label: '유저 관리'
    },
    {
      path: '/ranking',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
        </svg>
      ),
      label: '유저 랭킹'
    },
    {
      path: '/badges',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="8" r="5" />
          <path d="M8.5 12 7 22l5-3 5 3-1.5-10" />
          <path d="m10 8 1.3 1.3L14.5 6" />
        </svg>
      ),
      label: '뱃지 관리'
    },
    {
      path: '/hunter',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      ),
      label: '카츠헌터'
    },
    {
      path: '/hunter-japan',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      ),
      label: '일본 카츠헌터'
    },
    { path: '/discussion-topics', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m8 5 3 3-5 5-3-3 5-5Z M13 15h8v6H3v-6h3 M14 4h6v6" /></svg>, label: '토론 토픽' },
    { path: '/questions', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /></svg>, label: '자유 게시판' },
    {
      path: '/records',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="12" y1="18" x2="12" y2="12" />
          <line x1="9" y1="15" x2="15" y2="15" />
        </svg>
      ),
      label: '테이스팅 피드'
    },
    {
      path: '/launch-banner',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="m3 15 5-5 4 4 4-6 5 7" />
        </svg>
      ),
      label: '앱 배너'
    },
    {
      path: '/events',
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16v16H4zM12 4v16M4 10h16" /></svg>,
      label: '이벤트'
    },
    {
      path: '/push',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      ),
      label: '푸시 알림'
    },
    {
      path: '/katsu-news',
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 3h14v17a1 1 0 0 0 2 0V8h2v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V3h2Z" transform="translate(0 -1)" /><path d="M6 6h8M6 10h8M6 14h3M12 14h2M6 18h8" /></svg>,
      label: '돈가스 뉴스'
    },
    {
      path: '/encyclopedia',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          <line x1="8" y1="7" x2="16" y2="7" />
          <line x1="8" y1="11" x2="15" y2="11" />
        </svg>
      ),
      label: '백과사전'
    },
    {
      path: '/analytics',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      ),
      label: '집계 기록'
    },
    {
      path: '/og',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 4" />
          <path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07L13 20" />
        </svg>
      ),
      label: 'OG 설정'
    }
  ];

  return (
    <div className="admin-layout">
      {/* Mobile Top Tab Bar */}
      <nav className="mobile-tabbar">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`tabbar-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            <div className="tabbar-icon-wrap">
              {item.icon}
              {item.path === '/messages' && unrepliedCount > 0 && (
                <span className="tabbar-badge" />
              )}
              {item.path === '/pending-places' && pendingPlacesCount > 0 && (
                <span className="tabbar-badge" />
              )}
            </div>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-header">
          <div className="logo">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#D4A574" strokeWidth="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span className="logo-text">돈가스 지도 관리자</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.path === '/messages' && unrepliedCount > 0 && (
                <span className="nav-badge">{unrepliedCount}</span>
              )}
              {item.path === '/pending-places' && pendingPlacesCount > 0 && (
                <span className="nav-badge">{pendingPlacesCount}</span>
              )}
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button onClick={handleLogout} className="logout-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>로그아웃</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main">
        <UnrepliedMessageCountContext.Provider value={updateUnrepliedCount}>
          {children}
        </UnrepliedMessageCountContext.Provider>
      </main>
    </div>
  );
};

export default AdminLayout;
