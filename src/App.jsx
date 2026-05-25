import React, { useState, useEffect, useMemo } from 'react';
import { Heart, Shield, Calendar, MessageCircle, Wallet, User, ClipboardList, Users, ListChecks, Briefcase, Clock, MapPin, Phone, AlertTriangle, CheckCircle2, Plus, ArrowLeft, ChevronRight, Star, Camera, Send, Home, FileText, Activity, X, Edit3, UserCheck, PlayCircle, StopCircle } from 'lucide-react';

// ============================================================
// LumaZabota MVP v1.1 — 3 сквозных сценария
// 1) Семья: заявка + карта заботы
// 2) Координатор: подбор + назначение смены
// 3) Исполнитель: смена + отчёт
// ============================================================

const STORAGE_KEY = 'luma_state_v1';

// ---------- Дизайн-система (из UI Spec) ----------
const C = {
  teal: '#0B6F73',
  tealDark: '#085457',
  coral: '#F2766B',
  coralDark: '#D85C52',
  mint: '#DDF5F2',
  mintDeep: '#C2EBE5',
  cream: '#FAF1EA',
  creamDeep: '#F0E3D4',
  ink: '#1F2A2B',
  inkSoft: '#56666A',
  inkMute: '#8A989B',
  line: '#E5DDD2',
  white: '#FFFFFF',
  success: '#2E8B6C',
  warn: '#E08B2F',
  danger: '#C9483E',
};

// ---------- Начальное состояние (демо-данные) ----------
const seedState = () => ({
  currentRole: 'family', // family | coordinator | provider
  // Семьи
  families: [
    {
      id: 'fam1',
      ownerName: 'Айгерим Сатпаева',
      phone: '+7 701 234 56 78',
      city: 'Алматы',
      district: 'Бостандыкский',
    },
  ],
  // Подопечные
  recipients: [
    {
      id: 'rec1',
      familyId: 'fam1',
      name: 'Бахыт Сатпаев',
      age: 78,
      relation: 'Отец',
      address: 'мкр. Самал-2, д. 45, кв. 12',
      floor: '4',
      intercom: '12К',
    },
  ],
  // Карты заботы
  careMaps: [
    {
      id: 'cm1',
      recipientId: 'rec1',
      regime: 'Подъём 7:30, завтрак 8:00, прогулка 10:00, обед 13:00, дневной сон 14:00–15:30, ужин 18:30',
      tasks: ['Гигиена утром и вечером', 'Сопровождение на прогулке', 'Приготовление лёгкой еды', 'Контроль приёма лекарств по расписанию семьи'],
      risks: ['Риск падения — нужна поддержка при ходьбе', 'Забывчивость — не оставлять одного у плиты', 'Аллергия на цитрусовые'],
      rules: 'Ключи у консьержа. Фото отчёт разрешён только в общих комнатах. Питомцев нет.',
      emergencyContacts: [
        { name: 'Айгерим (дочь)', phone: '+7 701 234 56 78' },
        { name: 'Марат (сын)', phone: '+7 702 555 11 22' },
      ],
      consents: { dataProcessing: true, photoReports: true },
      completed: true,
    },
  ],
  // Профили исполнителей
  providers: [
    {
      id: 'prv1',
      name: 'Гульнара Ахметова',
      age: 47,
      experience: 8,
      services: ['Сиделка'],
      languages: ['Русский', 'Казахский'],
      city: 'Алматы',
      districts: ['Бостандыкский', 'Медеуский'],
      rating: 4.9,
      completedShifts: 142,
      hourlyRate: 2500,
      verified: true,
      badges: ['Проверен паспорт', 'Опыт подтверждён', 'Без жалоб'],
      bio: 'Опытная сиделка с медицинским образованием. Работаю с пожилыми людьми с деменцией, после инсульта, маломобильными.',
      status: 'active',
    },
    {
      id: 'prv2',
      name: 'Сауле Жумабаева',
      age: 39,
      experience: 5,
      services: ['Сиделка', 'Медсестра'],
      languages: ['Русский', 'Казахский', 'Английский'],
      city: 'Алматы',
      districts: ['Бостандыкский', 'Алмалинский'],
      rating: 4.8,
      completedShifts: 89,
      hourlyRate: 2800,
      verified: true,
      badges: ['Проверен паспорт', 'Опыт подтверждён'],
      bio: 'Медсестра с опытом ухода на дому. Делаю инъекции, измеряю давление, веду дневник состояния.',
      status: 'active',
    },
    {
      id: 'prv3',
      name: 'Айнура Каримова',
      age: 52,
      experience: 12,
      services: ['Сиделка'],
      languages: ['Русский', 'Казахский'],
      city: 'Алматы',
      districts: ['Медеуский', 'Турксибский'],
      rating: 4.7,
      completedShifts: 210,
      hourlyRate: 2400,
      verified: true,
      badges: ['Проверен паспорт', 'Лучшая месяца'],
      bio: 'Многолетний опыт ухода. Готовлю домашнюю еду, веду быт, сопровождаю на прогулки и в поликлинику.',
      status: 'active',
    },
  ],
  // Заявки
  requests: [
    {
      id: 'req1',
      familyId: 'fam1',
      recipientId: 'rec1',
      serviceType: 'Сиделка',
      schedule: 'Будни, 8:00–14:00',
      urgency: 'medium',
      comment: 'Нужна помощь утром: подъём, завтрак, прогулка, лёгкий обед. Папа после инсульта, нуждается в поддержке.',
      status: 'matching', // draft | needs_info | matching | candidates_sent | provider_selected | active | closed
      candidateIds: ['prv1', 'prv2', 'prv3'],
      createdAt: Date.now() - 86400000,
    },
  ],
  // Назначения и смены
  assignments: [],
  shifts: [],
  // Отчёты
  shiftReports: [],
  // Чаты — простой массив сообщений
  messages: [],
  // Логи действий (для audit_logs упрощённо)
  auditLog: [],
});

// ---------- Утилиты ----------
const fmtTime = (ts) => {
  const d = new Date(ts);
  return d.toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};
const fmtDate = (ts) => {
  const d = new Date(ts);
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'long' });
};
const fmtMoney = (n) => `${n.toLocaleString('ru-RU')} ₸`;
const uid = (prefix) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

// ============================================================
// ОБЩИЕ КОМПОНЕНТЫ UI
// ============================================================

const Pill = ({ children, color = 'mint', size = 'sm' }) => {
  const palette = {
    mint: { bg: C.mint, fg: C.tealDark },
    cream: { bg: C.cream, fg: C.ink },
    coral: { bg: '#FCE4E1', fg: C.coralDark },
    success: { bg: '#DCEFE5', fg: C.success },
    warn: { bg: '#FBEFD8', fg: C.warn },
    danger: { bg: '#F7DEDB', fg: C.danger },
    teal: { bg: C.teal, fg: C.white },
  };
  const p = palette[color] || palette.mint;
  return (
    <span style={{
      background: p.bg, color: p.fg,
      padding: size === 'lg' ? '6px 12px' : '3px 10px',
      borderRadius: 999, fontSize: size === 'lg' ? 13 : 12, fontWeight: 600,
      whiteSpace: 'nowrap', display: 'inline-block',
    }}>
      {children}
    </span>
  );
};

const Card = ({ children, style = {}, onClick }) => (
  <div onClick={onClick} style={{
    background: C.white,
    borderRadius: 22,
    padding: 18,
    boxShadow: '0 1px 2px rgba(11,111,115,0.04), 0 4px 14px rgba(11,111,115,0.06)',
    border: `1px solid ${C.line}`,
    cursor: onClick ? 'pointer' : 'default',
    transition: 'transform .15s ease, box-shadow .15s ease',
    ...style,
  }}>
    {children}
  </div>
);

const PrimaryBtn = ({ children, onClick, disabled, fullWidth = true, icon: Icon }) => (
  <button onClick={onClick} disabled={disabled} style={{
    width: fullWidth ? '100%' : 'auto',
    padding: '14px 20px',
    background: disabled ? '#B8C5C7' : C.coral,
    color: C.white,
    border: 'none',
    borderRadius: 16,
    fontSize: 15,
    fontWeight: 700,
    cursor: disabled ? 'not-allowed' : 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    boxShadow: disabled ? 'none' : '0 4px 14px rgba(242,118,107,0.32)',
    transition: 'transform .1s ease, background .15s ease',
  }}
    onMouseDown={e => !disabled && (e.currentTarget.style.transform = 'scale(0.98)')}
    onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
    onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
  >
    {Icon && <Icon size={18} strokeWidth={2.4} />}
    {children}
  </button>
);

const SecondaryBtn = ({ children, onClick, fullWidth = true, icon: Icon, color = 'teal' }) => (
  <button onClick={onClick} style={{
    width: fullWidth ? '100%' : 'auto',
    padding: '12px 18px',
    background: C.mint,
    color: color === 'teal' ? C.tealDark : C.coralDark,
    border: 'none',
    borderRadius: 14,
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  }}>
    {Icon && <Icon size={16} strokeWidth={2.4} />}
    {children}
  </button>
);

const TextInput = ({ label, value, onChange, placeholder, multiline = false, type = 'text' }) => (
  <label style={{ display: 'block', marginBottom: 16 }}>
    {label && <div style={{ fontSize: 13, fontWeight: 600, color: C.inkSoft, marginBottom: 6 }}>{label}</div>}
    {multiline ? (
      <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        rows={3}
        style={{
          width: '100%', padding: '12px 14px', border: `1.5px solid ${C.line}`, borderRadius: 14,
          fontSize: 15, fontFamily: 'inherit', resize: 'vertical', background: C.white, color: C.ink,
          outline: 'none', transition: 'border-color .15s ease',
        }}
        onFocus={e => e.target.style.borderColor = C.teal}
        onBlur={e => e.target.style.borderColor = C.line}
      />
    ) : (
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{
          width: '100%', padding: '12px 14px', border: `1.5px solid ${C.line}`, borderRadius: 14,
          fontSize: 15, fontFamily: 'inherit', background: C.white, color: C.ink,
          outline: 'none', transition: 'border-color .15s ease', boxSizing: 'border-box',
        }}
        onFocus={e => e.target.style.borderColor = C.teal}
        onBlur={e => e.target.style.borderColor = C.line}
      />
    )}
  </label>
);

const Select = ({ label, value, onChange, options }) => (
  <label style={{ display: 'block', marginBottom: 16 }}>
    {label && <div style={{ fontSize: 13, fontWeight: 600, color: C.inkSoft, marginBottom: 6 }}>{label}</div>}
    <select value={value} onChange={e => onChange(e.target.value)}
      style={{
        width: '100%', padding: '12px 14px', border: `1.5px solid ${C.line}`, borderRadius: 14,
        fontSize: 15, fontFamily: 'inherit', background: C.white, color: C.ink,
        outline: 'none', appearance: 'none', cursor: 'pointer',
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%230B6F73' stroke-width='2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px center',
      }}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </label>
);

const StatusBadge = ({ status }) => {
  const map = {
    draft:             { label: 'Черновик', color: 'cream' },
    needs_info:        { label: 'Требует уточнения', color: 'warn' },
    matching:          { label: 'Подбор идёт', color: 'mint' },
    candidates_sent:   { label: 'Кандидаты отправлены', color: 'mint' },
    provider_selected: { label: 'Специалист выбран', color: 'success' },
    active:            { label: 'Активна', color: 'success' },
    closed:            { label: 'Закрыта', color: 'cream' },

    created:          { label: 'Создана', color: 'cream' },
    waiting_confirm:  { label: 'Ждёт подтверждения', color: 'warn' },
    confirmed:        { label: 'Подтверждена', color: 'mint' },
    on_way:           { label: 'В пути', color: 'mint' },
    started:          { label: 'Идёт смена', color: 'success' },
    completed:        { label: 'Завершена', color: 'success' },
    report_sent:      { label: 'Отчёт отправлен', color: 'success' },
    family_confirmed: { label: 'Подтверждена семьёй', color: 'success' },
  };
  const v = map[status] || { label: status, color: 'cream' };
  return <Pill color={v.color}>{v.label}</Pill>;
};

const Modal = ({ open, onClose, children, title }) => {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, background: 'rgba(31,42,43,0.55)',
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 1000,
      backdropFilter: 'blur(4px)',
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: C.white, width: '100%', maxWidth: 480,
        borderTopLeftRadius: 28, borderTopRightRadius: 28,
        padding: '22px 22px 28px', maxHeight: '85vh', overflowY: 'auto',
        animation: 'slideUp .25s ease-out',
      }}>
        <div style={{ width: 44, height: 4, background: C.line, borderRadius: 4, margin: '0 auto 16px' }} />
        {title && <h3 style={{ margin: '0 0 16px', fontSize: 19, color: C.ink, fontWeight: 700 }}>{title}</h3>}
        {children}
      </div>
    </div>
  );
};

const ScreenHeader = ({ title, subtitle, onBack, action }) => (
  <div style={{
    padding: '18px 20px 16px',
    background: C.white,
    borderBottom: `1px solid ${C.line}`,
    display: 'flex', alignItems: 'center', gap: 12,
    position: 'sticky', top: 0, zIndex: 50,
  }}>
    {onBack && (
      <button onClick={onBack} style={{
        background: C.mint, border: 'none', width: 38, height: 38, borderRadius: 12,
        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0,
      }}>
        <ArrowLeft size={20} color={C.tealDark} strokeWidth={2.4} />
      </button>
    )}
    <div style={{ flex: 1, minWidth: 0 }}>
      <h1 style={{ margin: 0, fontSize: 19, fontWeight: 700, color: C.ink, lineHeight: 1.2 }}>{title}</h1>
      {subtitle && <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 2 }}>{subtitle}</div>}
    </div>
    {action}
  </div>
);
// ============================================================
// FAMILY SCREENS — Семья
// ============================================================

const FamilyHome = ({ state, setState, navigate }) => {
  const family = state.families[0];
  const recipient = state.recipients.find(r => r.familyId === family.id);
  const careMap = state.careMaps.find(c => c.recipientId === recipient?.id);
  const myRequest = state.requests.find(r => r.familyId === family.id);
  const myShifts = state.shifts.filter(s => {
    const a = state.assignments.find(a => a.id === s.assignmentId);
    return a && state.requests.find(r => r.id === a.requestId)?.familyId === family.id;
  });
  const todayShift = myShifts.find(s => ['confirmed', 'on_way', 'started'].includes(s.status));
  const recentShifts = myShifts.filter(s => ['completed', 'report_sent', 'family_confirmed'].includes(s.status)).slice(0, 3);
  const provider = todayShift ? state.providers.find(p => {
    const a = state.assignments.find(a => a.id === todayShift.assignmentId);
    return p.id === a?.providerId;
  }) : null;

  return (
    <div style={{ padding: '20px 18px 100px' }}>
      {/* Приветствие */}
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 13, color: C.inkSoft, fontWeight: 500 }}>Здравствуйте,</div>
        <h2 style={{ margin: '2px 0 0', fontSize: 24, fontWeight: 700, color: C.ink }}>{family.ownerName.split(' ')[0]}</h2>
      </div>

      {/* Сегодняшняя смена */}
      {todayShift && provider ? (
        <Card style={{ marginBottom: 16, background: `linear-gradient(135deg, ${C.mint} 0%, ${C.mintDeep} 100%)`, border: 'none' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.tealDark, textTransform: 'uppercase', letterSpacing: 0.6 }}>
                Сегодняшняя забота
              </div>
              <div style={{ fontSize: 18, fontWeight: 700, color: C.ink, marginTop: 6 }}>
                {fmtDate(todayShift.startAt)} · {new Date(todayShift.startAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}–{new Date(todayShift.endAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
            <StatusBadge status={todayShift.status} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'rgba(255,255,255,0.7)', borderRadius: 14 }}>
            <div style={{
              width: 46, height: 46, borderRadius: '50%', background: C.teal,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: C.white, fontWeight: 700, fontSize: 18,
            }}>
              {provider.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{provider.name}</div>
              <div style={{ fontSize: 12, color: C.inkSoft, display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <Star size={12} fill={C.coral} color={C.coral} strokeWidth={0} />
                {provider.rating} · {provider.experience} лет опыта
              </div>
            </div>
            <button style={{ background: C.teal, border: 'none', width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
              onClick={() => navigate({ screen: 'family_chat', shiftId: todayShift.id })}>
              <MessageCircle size={18} color={C.white} strokeWidth={2.4} />
            </button>
          </div>
        </Card>
      ) : (
        <Card style={{ marginBottom: 16, background: C.cream, border: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Heart size={20} color={C.coral} strokeWidth={2.2} />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>Сегодня смен нет</div>
              <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4, lineHeight: 1.5 }}>
                {myRequest ? 'Координатор работает над вашей заявкой. Мы сообщим, когда будут готовы кандидаты.' : 'Создайте заявку, чтобы подобрать специалиста.'}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Быстрые действия */}
      <div style={{ fontSize: 14, fontWeight: 700, color: C.inkSoft, margin: '10px 4px 12px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
        Что сделать сейчас
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 22 }}>
        <QuickAction icon={Plus} label="Новая заявка" color="coral" onClick={() => navigate({ screen: 'family_new_request' })} />
        <QuickAction icon={ClipboardList} label="Карта заботы" color="teal" onClick={() => navigate({ screen: 'family_care_map' })} done={careMap?.completed} />
      </div>

      {/* Заявка в работе */}
      {myRequest && (
        <Card style={{ marginBottom: 14 }} onClick={() => navigate({ screen: 'family_request_detail', requestId: myRequest.id })}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: 12, color: C.inkSoft, fontWeight: 600 }}>МОЯ ЗАЯВКА</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: C.ink, marginTop: 4 }}>{myRequest.serviceType}</div>
            </div>
            <StatusBadge status={myRequest.status} />
          </div>
          <div style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.5 }}>{myRequest.schedule}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.line}` }}>
            <span style={{ fontSize: 13, color: C.tealDark, fontWeight: 600 }}>
              {myRequest.status === 'candidates_sent' ? `${myRequest.candidateIds.length} кандидата готовы` :
               myRequest.status === 'matching' ? 'Координатор подбирает специалиста' :
               myRequest.status === 'provider_selected' ? 'Специалист назначен' :
               'В работе'}
            </span>
            <ChevronRight size={18} color={C.inkMute} />
          </div>
        </Card>
      )}

      {/* Недавние отчёты */}
      {recentShifts.length > 0 && (
        <>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.inkSoft, margin: '20px 4px 12px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Недавние смены
          </div>
          {recentShifts.map(s => {
            const a = state.assignments.find(a => a.id === s.assignmentId);
            const p = state.providers.find(p => p.id === a?.providerId);
            const r = state.shiftReports.find(r => r.shiftId === s.id);
            return (
              <Card key={s.id} style={{ marginBottom: 10 }} onClick={() => navigate({ screen: 'family_shift_detail', shiftId: s.id })}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 12, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <CheckCircle2 size={22} color={C.tealDark} strokeWidth={2.2} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: C.ink }}>{fmtDate(s.startAt)}</div>
                    <div style={{ fontSize: 12, color: C.inkSoft, marginTop: 2 }}>{p?.name} · отчёт {r ? 'готов' : 'ожидается'}</div>
                  </div>
                  <ChevronRight size={18} color={C.inkMute} />
                </div>
              </Card>
            );
          })}
        </>
      )}
    </div>
  );
};

const QuickAction = ({ icon: Icon, label, color, onClick, done }) => (
  <div onClick={onClick} style={{
    padding: 16, borderRadius: 18, cursor: 'pointer',
    background: color === 'coral' ? C.coral : C.teal,
    color: C.white, position: 'relative', overflow: 'hidden',
  }}>
    <Icon size={22} strokeWidth={2.2} />
    <div style={{ fontSize: 14, fontWeight: 700, marginTop: 10, lineHeight: 1.3 }}>{label}</div>
    {done && (
      <div style={{ position: 'absolute', top: 12, right: 12, width: 22, height: 22, borderRadius: '50%', background: 'rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CheckCircle2 size={14} color={C.white} strokeWidth={3} />
      </div>
    )}
  </div>
);

// ---------- Создание заявки ----------
const FamilyNewRequest = ({ state, setState, navigate }) => {
  const [serviceType, setServiceType] = useState('Сиделка');
  const [schedule, setSchedule] = useState('');
  const [urgency, setUrgency] = useState('medium');
  const [comment, setComment] = useState('');
  const [step, setStep] = useState(1);

  const family = state.families[0];
  const recipient = state.recipients.find(r => r.familyId === family.id);
  const careMap = state.careMaps.find(c => c.recipientId === recipient?.id);

  const submit = () => {
    const newReq = {
      id: uid('req'),
      familyId: family.id,
      recipientId: recipient.id,
      serviceType,
      schedule,
      urgency,
      comment,
      status: careMap?.completed ? 'matching' : 'needs_info',
      candidateIds: [],
      createdAt: Date.now(),
    };
    setState(s => ({
      ...s,
      requests: [...s.requests, newReq],
      auditLog: [...s.auditLog, { ts: Date.now(), action: 'request_created', who: family.ownerName, entity: newReq.id }],
    }));
    navigate({ screen: 'family_request_success', requestId: newReq.id });
  };

  if (step === 1) {
    return (
      <>
        <ScreenHeader title="Новая заявка" subtitle="Шаг 1 из 2 · Услуга" onBack={() => navigate({ screen: 'family_home' })} />
        <div style={{ padding: '22px 18px 100px' }}>
          <div style={{ marginBottom: 8, fontSize: 14, fontWeight: 700, color: C.inkSoft }}>Какая помощь нужна</div>
          <div style={{ display: 'grid', gap: 10, marginBottom: 22 }}>
            {['Сиделка', 'Няня', 'Домработница', 'Медсестра'].map(s => (
              <div key={s} onClick={() => setServiceType(s)} style={{
                padding: '16px 18px', borderRadius: 16, cursor: 'pointer',
                background: serviceType === s ? C.mint : C.white,
                border: `2px solid ${serviceType === s ? C.teal : C.line}`,
                display: 'flex', alignItems: 'center', gap: 12,
                transition: 'all .15s ease',
              }}>
                <div style={{
                  width: 22, height: 22, borderRadius: '50%',
                  border: `2.5px solid ${serviceType === s ? C.teal : C.line}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  {serviceType === s && <div style={{ width: 10, height: 10, borderRadius: '50%', background: C.teal }} />}
                </div>
                <span style={{ fontSize: 16, fontWeight: 600, color: C.ink }}>{s}</span>
              </div>
            ))}
          </div>

          <div style={{ marginBottom: 8, fontSize: 14, fontWeight: 700, color: C.inkSoft }}>Срочность</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 22 }}>
            {[{v:'low',l:'Можно подождать'},{v:'medium',l:'В течение недели'},{v:'high',l:'Срочно'}].map(o => (
              <div key={o.v} onClick={() => setUrgency(o.v)} style={{
                padding: '12px 8px', borderRadius: 12, cursor: 'pointer', textAlign: 'center',
                background: urgency === o.v ? (o.v === 'high' ? C.coral : C.teal) : C.white,
                color: urgency === o.v ? C.white : C.ink,
                border: `1.5px solid ${urgency === o.v ? 'transparent' : C.line}`,
                fontSize: 12, fontWeight: 600, lineHeight: 1.3,
              }}>{o.l}</div>
            ))}
          </div>

          <PrimaryBtn onClick={() => setStep(2)} disabled={!serviceType}>Дальше</PrimaryBtn>
        </div>
      </>
    );
  }

  return (
    <>
      <ScreenHeader title="Новая заявка" subtitle="Шаг 2 из 2 · Детали" onBack={() => setStep(1)} />
      <div style={{ padding: '22px 18px 100px' }}>
        <TextInput label="График (например, будни 8:00–14:00)" value={schedule} onChange={setSchedule} placeholder="Когда нужна помощь" />
        <TextInput label="Комментарий координатору" value={comment} onChange={setComment} placeholder="Кратко опишите ситуацию: состояние подопечного, особенности, пожелания" multiline />

        {!careMap?.completed && (
          <div style={{ padding: 14, background: '#FBEFD8', borderRadius: 14, marginBottom: 18, display: 'flex', gap: 10 }}>
            <AlertTriangle size={20} color={C.warn} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: 13, color: C.ink, lineHeight: 1.5 }}>
              Карта заботы ещё не заполнена. Без неё подбор займёт больше времени.
              <div onClick={() => navigate({ screen: 'family_care_map' })} style={{ color: C.tealDark, fontWeight: 700, marginTop: 6, cursor: 'pointer' }}>Заполнить карту →</div>
            </div>
          </div>
        )}

        <PrimaryBtn onClick={submit} disabled={!schedule || !comment}>Отправить заявку</PrimaryBtn>
      </div>
    </>
  );
};

const FamilyRequestSuccess = ({ navigate }) => (
  <div style={{ padding: '60px 24px 100px', textAlign: 'center' }}>
    <div style={{
      width: 88, height: 88, borderRadius: '50%', background: C.mint,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      margin: '0 auto 24px',
    }}>
      <CheckCircle2 size={44} color={C.teal} strokeWidth={2} />
    </div>
    <h2 style={{ margin: '0 0 12px', fontSize: 24, fontWeight: 700, color: C.ink }}>Заявка отправлена</h2>
    <p style={{ color: C.inkSoft, fontSize: 15, lineHeight: 1.6, marginBottom: 32, maxWidth: 320, margin: '0 auto 32px' }}>
      Координатор изучит вашу заявку и подберёт 3–5 подходящих специалистов. Обычно это занимает до 24 часов.
    </p>
    <PrimaryBtn onClick={() => navigate({ screen: 'family_home' })}>На главную</PrimaryBtn>
  </div>
);

// ---------- Карта заботы ----------
const FamilyCareMap = ({ state, setState, navigate }) => {
  const family = state.families[0];
  const recipient = state.recipients.find(r => r.familyId === family.id);
  const existing = state.careMaps.find(c => c.recipientId === recipient?.id);

  const [name, setName] = useState(recipient?.name || '');
  const [age, setAge] = useState(recipient?.age?.toString() || '');
  const [address, setAddress] = useState(recipient?.address || '');
  const [regime, setRegime] = useState(existing?.regime || '');
  const [tasks, setTasks] = useState(existing?.tasks?.join('\n') || '');
  const [risks, setRisks] = useState(existing?.risks?.join('\n') || '');
  const [rules, setRules] = useState(existing?.rules || '');
  const [contact1, setContact1] = useState(existing?.emergencyContacts?.[0]?.phone || family.phone);
  const [consent, setConsent] = useState(existing?.consents?.dataProcessing || false);

  const save = () => {
    const updRecipient = { ...recipient, name, age: parseInt(age) || recipient.age, address };
    const updMap = {
      id: existing?.id || uid('cm'),
      recipientId: recipient.id,
      regime,
      tasks: tasks.split('\n').filter(Boolean),
      risks: risks.split('\n').filter(Boolean),
      rules,
      emergencyContacts: [{ name: family.ownerName, phone: contact1 }],
      consents: { dataProcessing: consent, photoReports: false },
      completed: !!(name && age && address && regime && tasks && consent),
    };
    setState(s => ({
      ...s,
      recipients: s.recipients.map(r => r.id === recipient.id ? updRecipient : r),
      careMaps: existing
        ? s.careMaps.map(c => c.id === existing.id ? updMap : c)
        : [...s.careMaps, updMap],
      auditLog: [...s.auditLog, { ts: Date.now(), action: 'care_map_saved', who: family.ownerName, entity: updMap.id }],
    }));
    navigate({ screen: 'family_home' });
  };

  return (
    <>
      <ScreenHeader title="Карта заботы" subtitle="Главный документ для подбора специалиста" onBack={() => navigate({ screen: 'family_home' })} />
      <div style={{ padding: '20px 18px 100px' }}>
        <Section title="О подопечном" icon={Heart}>
          <TextInput label="Имя" value={name} onChange={setName} placeholder="ФИО" />
          <TextInput label="Возраст" value={age} onChange={setAge} placeholder="78" type="number" />
          <TextInput label="Адрес" value={address} onChange={setAddress} placeholder="Улица, дом, квартира" />
        </Section>

        <Section title="Режим дня" icon={Clock}>
          <TextInput label="Опишите режим" value={regime} onChange={setRegime} placeholder="Подъём, питание, прогулка, сон, процедуры" multiline />
        </Section>

        <Section title="Задачи" icon={ListChecks}>
          <TextInput label="Что должен делать специалист (по строке на задачу)" value={tasks} onChange={setTasks} placeholder="Гигиена&#10;Приготовление еды&#10;Сопровождение на прогулке" multiline />
        </Section>

        <Section title="Риски и ограничения" icon={AlertTriangle}>
          <TextInput label="Особенности, аллергии, риски (по строке)" value={risks} onChange={setRisks} placeholder="Риск падения&#10;Аллергия на цитрусовые" multiline />
        </Section>

        <Section title="Правила дома" icon={Home}>
          <TextInput label="Доступ, фото, гости, питомцы" value={rules} onChange={setRules} placeholder="Ключи у консьержа, фото только в общих комнатах" multiline />
        </Section>

        <Section title="Экстренный контакт" icon={Phone}>
          <TextInput label="Телефон ответственного" value={contact1} onChange={setContact1} placeholder="+7 ..." />
        </Section>

        <div onClick={() => setConsent(!consent)} style={{
          display: 'flex', gap: 12, padding: 16, background: consent ? C.mint : C.white,
          border: `2px solid ${consent ? C.teal : C.line}`, borderRadius: 16, cursor: 'pointer',
          marginBottom: 22, alignItems: 'flex-start',
        }}>
          <div style={{
            width: 22, height: 22, borderRadius: 6, flexShrink: 0,
            background: consent ? C.teal : 'transparent', border: `2px solid ${consent ? C.teal : C.line}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {consent && <CheckCircle2 size={14} color={C.white} strokeWidth={3} />}
          </div>
          <div style={{ fontSize: 13, color: C.ink, lineHeight: 1.5 }}>
            Я даю согласие на обработку персональных данных подопечного. Данные используются только для подбора специалиста и контроля качества.
          </div>
        </div>

        <PrimaryBtn onClick={save} disabled={!name || !age || !address || !regime || !tasks || !consent} icon={CheckCircle2}>
          Сохранить карту заботы
        </PrimaryBtn>
      </div>
    </>
  );
};

const Section = ({ title, icon: Icon, children }) => (
  <div style={{ marginBottom: 20 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
      <div style={{ width: 30, height: 30, borderRadius: 9, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={16} color={C.tealDark} strokeWidth={2.4} />
      </div>
      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.ink }}>{title}</h3>
    </div>
    {children}
  </div>
);

// ---------- Детали заявки + выбор кандидата ----------
const FamilyRequestDetail = ({ state, setState, navigate, params }) => {
  const req = state.requests.find(r => r.id === params.requestId);
  if (!req) return null;
  const candidates = req.candidateIds.map(id => state.providers.find(p => p.id === id)).filter(Boolean);

  const selectProvider = (providerId) => {
    setState(s => ({
      ...s,
      requests: s.requests.map(r => r.id === req.id ? { ...r, status: 'provider_selected', selectedProviderId: providerId } : r),
      auditLog: [...s.auditLog, { ts: Date.now(), action: 'family_selected_provider', who: 'family', entity: providerId }],
    }));
    navigate({ screen: 'family_home' });
  };

  return (
    <>
      <ScreenHeader title="Моя заявка" subtitle={req.serviceType} onBack={() => navigate({ screen: 'family_home' })} />
      <div style={{ padding: '20px 18px 100px' }}>
        <Card style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{req.schedule}</div>
            <StatusBadge status={req.status} />
          </div>
          <div style={{ fontSize: 14, color: C.inkSoft, lineHeight: 1.6 }}>{req.comment}</div>
        </Card>

        {req.status === 'matching' && (
          <Card style={{ background: C.cream, border: 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <Activity size={18} color={C.tealDark} />
              <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>Координатор работает над подбором</div>
            </div>
            <div style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.5 }}>
              Подберём 3–5 кандидатов под ваши задачи. Обычно занимает до 24 часов. Уведомим вас, когда профили будут готовы.
            </div>
          </Card>
        )}

        {req.status === 'candidates_sent' && candidates.length > 0 && (
          <>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.inkSoft, margin: '8px 4px 12px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Подобранные специалисты
            </div>
            {candidates.map(p => (
              <Card key={p.id} style={{ marginBottom: 12 }}>
                <ProviderCard provider={p} onSelect={() => selectProvider(p.id)} />
              </Card>
            ))}
          </>
        )}

        {req.status === 'provider_selected' && (
          <Card style={{ background: C.mint, border: 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle2 size={22} color={C.tealDark} />
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>Специалист выбран</div>
                <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 2 }}>Координатор согласует первую смену</div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </>
  );
};

const ProviderCard = ({ provider, onSelect, compact = false }) => (
  <div>
    <div style={{ display: 'flex', gap: 12, marginBottom: compact ? 0 : 12 }}>
      <div style={{
        width: 56, height: 56, borderRadius: 16, background: C.mint, flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: C.tealDark, fontWeight: 700, fontSize: 18,
      }}>
        {provider.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 16, fontWeight: 700, color: C.ink }}>{provider.name}</span>
          {provider.verified && <Shield size={14} color={C.success} strokeWidth={2.4} />}
        </div>
        <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 2, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <Star size={13} fill={C.coral} color={C.coral} strokeWidth={0} />
            {provider.rating}
          </span>
          <span>·</span>
          <span>{provider.experience} лет</span>
          <span>·</span>
          <span>{provider.completedShifts} смен</span>
        </div>
        <div style={{ fontSize: 13, color: C.ink, marginTop: 6, fontWeight: 600 }}>{fmtMoney(provider.hourlyRate)}/час</div>
      </div>
    </div>
    {!compact && (
      <>
        <div style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.55, marginBottom: 12 }}>{provider.bio}</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
          {provider.badges.map(b => <Pill key={b} color="mint">{b}</Pill>)}
        </div>
        {onSelect && <PrimaryBtn onClick={onSelect} icon={UserCheck}>Выбрать этого специалиста</PrimaryBtn>}
      </>
    )}
  </div>
);

// ---------- Детали смены и отчёт ----------
const FamilyShiftDetail = ({ state, setState, navigate, params }) => {
  const shift = state.shifts.find(s => s.id === params.shiftId);
  if (!shift) return null;
  const assignment = state.assignments.find(a => a.id === shift.assignmentId);
  const provider = state.providers.find(p => p.id === assignment?.providerId);
  const report = state.shiftReports.find(r => r.shiftId === shift.id);

  const confirmReport = () => {
    setState(s => ({
      ...s,
      shifts: s.shifts.map(sh => sh.id === shift.id ? { ...sh, status: 'family_confirmed' } : sh),
      auditLog: [...s.auditLog, { ts: Date.now(), action: 'family_confirmed_shift', who: 'family', entity: shift.id }],
    }));
  };

  return (
    <>
      <ScreenHeader title={fmtDate(shift.startAt)} subtitle="Смена" onBack={() => navigate({ screen: 'family_home' })} />
      <div style={{ padding: '20px 18px 100px' }}>
        <Card style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 13, color: C.inkSoft, fontWeight: 600 }}>ВРЕМЯ</div>
              <div style={{ fontSize: 17, fontWeight: 700, color: C.ink, marginTop: 4 }}>
                {new Date(shift.startAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}–
                {new Date(shift.endAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
            <StatusBadge status={shift.status} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderTop: `1px solid ${C.line}` }}>
            <ProviderCard provider={provider} compact />
          </div>
        </Card>

        {report ? (
          <Card>
            <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700, color: C.ink }}>Отчёт смены</h3>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 13, color: C.inkSoft, fontWeight: 600, marginBottom: 8 }}>ЗАДАЧИ</div>
              {report.checklist.map((t, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0' }}>
                  <CheckCircle2 size={18} color={t.done ? C.success : C.inkMute} strokeWidth={2.2} />
                  <span style={{ fontSize: 14, color: t.done ? C.ink : C.inkSoft, textDecoration: t.done ? 'none' : 'line-through' }}>{t.label}</span>
                </div>
              ))}
            </div>
            {report.mood && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 13, color: C.inkSoft, fontWeight: 600, marginBottom: 8 }}>НАСТРОЕНИЕ ПОДОПЕЧНОГО</div>
                <div style={{ fontSize: 15, color: C.ink }}>{report.mood}</div>
              </div>
            )}
            {report.comment && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 13, color: C.inkSoft, fontWeight: 600, marginBottom: 8 }}>КОММЕНТАРИЙ СПЕЦИАЛИСТА</div>
                <div style={{ fontSize: 14, color: C.ink, lineHeight: 1.6, padding: 12, background: C.cream, borderRadius: 12 }}>{report.comment}</div>
              </div>
            )}
            {shift.status !== 'family_confirmed' && (
              <PrimaryBtn onClick={confirmReport} icon={CheckCircle2}>Подтвердить отчёт</PrimaryBtn>
            )}
            {shift.status === 'family_confirmed' && (
              <div style={{ padding: 14, background: C.mint, borderRadius: 14, textAlign: 'center', fontSize: 14, color: C.tealDark, fontWeight: 600 }}>
                ✓ Вы подтвердили отчёт
              </div>
            )}
          </Card>
        ) : (
          <Card style={{ background: C.cream, border: 'none', textAlign: 'center', padding: '28px 18px' }}>
            <Clock size={32} color={C.inkSoft} strokeWidth={2} style={{ margin: '0 auto 12px' }} />
            <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>Отчёт пока не готов</div>
            <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4 }}>Появится после завершения смены</div>
          </Card>
        )}
      </div>
    </>
  );
};
// ============================================================
// COORDINATOR SCREENS — Координатор
// ============================================================

const CoordinatorDesk = ({ state, setState, navigate }) => {
  const newRequests = state.requests.filter(r => r.status === 'needs_info' || r.status === 'matching');
  const inProgress = state.requests.filter(r => ['candidates_sent', 'provider_selected'].includes(r.status));
  const activeShifts = state.shifts.filter(s => ['confirmed', 'on_way', 'started'].includes(s.status));
  const pendingConfirm = state.shifts.filter(s => s.status === 'report_sent');

  return (
    <div style={{ padding: '20px 18px 100px' }}>
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 13, color: C.inkSoft, fontWeight: 500 }}>Рабочий стол</div>
        <h2 style={{ margin: '2px 0 0', fontSize: 24, fontWeight: 700, color: C.ink }}>Координатор</h2>
      </div>

      {/* Сводка */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 22 }}>
        <StatTile label="Новые заявки" value={newRequests.length} color={newRequests.length > 0 ? 'coral' : 'mint'} icon={ClipboardList} />
        <StatTile label="Активные смены" value={activeShifts.length} color="teal" icon={Activity} />
        <StatTile label="В подборе" value={inProgress.length} color="mint" icon={Users} />
        <StatTile label="Ждут проверки" value={pendingConfirm.length} color="warn" icon={FileText} />
      </div>

      {/* Очередь приоритетных задач */}
      <div style={{ fontSize: 14, fontWeight: 700, color: C.inkSoft, margin: '6px 4px 12px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
        Приоритетные задачи
      </div>

      {newRequests.length === 0 && inProgress.length === 0 && (
        <Card style={{ textAlign: 'center', padding: '32px 18px', background: C.cream, border: 'none' }}>
          <CheckCircle2 size={36} color={C.success} strokeWidth={2} style={{ margin: '0 auto 10px' }} />
          <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>Все задачи в работе</div>
          <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4 }}>Новые заявки появятся здесь</div>
        </Card>
      )}

      {[...newRequests, ...inProgress].map(req => {
        const family = state.families.find(f => f.id === req.familyId);
        return (
          <Card key={req.id} style={{ marginBottom: 12 }} onClick={() => navigate({ screen: 'coord_request', requestId: req.id })}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, color: C.inkSoft, fontWeight: 600 }}>{family?.ownerName}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: C.ink, marginTop: 4 }}>{req.serviceType}</div>
                <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4 }}>{req.schedule}</div>
              </div>
              <StatusBadge status={req.status} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: `1px solid ${C.line}` }}>
              <span style={{ fontSize: 12, color: C.inkMute }}>{fmtTime(req.createdAt)}</span>
              {req.urgency === 'high' && <Pill color="coral">Срочно</Pill>}
              <ChevronRight size={18} color={C.inkMute} />
            </div>
          </Card>
        );
      })}

      {/* Подтверждённые смены */}
      {activeShifts.length > 0 && (
        <>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.inkSoft, margin: '22px 4px 12px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Идут сейчас
          </div>
          {activeShifts.map(s => {
            const a = state.assignments.find(a => a.id === s.assignmentId);
            const p = state.providers.find(p => p.id === a?.providerId);
            const r = state.requests.find(r => r.id === a?.requestId);
            const f = state.families.find(f => f.id === r?.familyId);
            return (
              <Card key={s.id} style={{ marginBottom: 10 }} onClick={() => navigate({ screen: 'coord_shift', shiftId: s.id })}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: s.status === 'started' ? C.coral : C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <PlayCircle size={20} color={s.status === 'started' ? C.white : C.tealDark} strokeWidth={2.2} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: C.ink }}>{p?.name} → {f?.ownerName}</div>
                    <div style={{ fontSize: 12, color: C.inkSoft, marginTop: 2 }}>
                      {new Date(s.startAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}–
                      {new Date(s.endAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              </Card>
            );
          })}
        </>
      )}
    </div>
  );
};

const StatTile = ({ label, value, color, icon: Icon }) => {
  const bg = color === 'coral' ? C.coral : color === 'teal' ? C.teal : color === 'warn' ? '#FBEFD8' : C.mint;
  const fg = (color === 'coral' || color === 'teal') ? C.white : C.tealDark;
  return (
    <div style={{ padding: 16, borderRadius: 18, background: bg, color: fg }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Icon size={22} strokeWidth={2.2} />
        <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1 }}>{value}</div>
      </div>
      <div style={{ fontSize: 12, fontWeight: 600, marginTop: 8, opacity: 0.9 }}>{label}</div>
    </div>
  );
};

// ---------- Карточка заявки + подбор кандидатов ----------
const CoordinatorRequestDetail = ({ state, setState, navigate, params }) => {
  const req = state.requests.find(r => r.id === params.requestId);
  if (!req) return null;
  const family = state.families.find(f => f.id === req.familyId);
  const recipient = state.recipients.find(r => r.id === req.recipientId);
  const careMap = state.careMaps.find(c => c.recipientId === recipient?.id);

  // Алгоритм подбора (упрощённо по Tech Spec §7)
  const candidates = useMemo(() => {
    return state.providers
      .filter(p => p.status === 'active')
      .map(p => {
        let score = 0;
        const reasons = [];
        if (p.services.includes(req.serviceType)) { score += 20; reasons.push('Совпадение услуги'); }
        if (p.districts?.includes(family?.district)) { score += 15; reasons.push('Рядом с домом'); }
        if (p.rating >= 4.5) { score += 15; reasons.push('Высокий рейтинг'); }
        if (p.experience >= 5) { score += 10; reasons.push('Опытный'); }
        if (p.verified) { score += 25; reasons.push('Документы проверены'); }
        score += Math.min(15, Math.floor(p.rating * 3));
        return { provider: p, score, reasons };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [req, state.providers, family]);

  const sendToFamily = () => {
    setState(s => ({
      ...s,
      requests: s.requests.map(r => r.id === req.id ? {
        ...r, status: 'candidates_sent', candidateIds: candidates.map(c => c.provider.id),
      } : r),
      auditLog: [...s.auditLog, { ts: Date.now(), action: 'candidates_sent_to_family', who: 'coordinator', entity: req.id }],
    }));
    navigate({ screen: 'coord_desk' });
  };

  const [showAssignModal, setShowAssignModal] = useState(false);

  return (
    <>
      <ScreenHeader title="Заявка" subtitle={family?.ownerName} onBack={() => navigate({ screen: 'coord_desk' })} />
      <div style={{ padding: '20px 18px 100px' }}>
        {/* Информация о заявке */}
        <Card style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: C.ink }}>{req.serviceType}</div>
              <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4 }}>{req.schedule}</div>
            </div>
            <StatusBadge status={req.status} />
          </div>
          <div style={{ fontSize: 14, color: C.ink, lineHeight: 1.6, padding: 12, background: C.cream, borderRadius: 12 }}>
            {req.comment}
          </div>
        </Card>

        {/* Семья и подопечный */}
        <Card style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, color: C.inkSoft, fontWeight: 700, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 }}>Семья</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: C.coral, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16 }}>
              {family.ownerName.split(' ').map(w => w[0]).join('').slice(0, 2)}
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{family.ownerName}</div>
              <div style={{ fontSize: 13, color: C.inkSoft }}>{family.phone} · {family.city}</div>
            </div>
          </div>
          {recipient && (
            <div style={{ paddingTop: 12, borderTop: `1px solid ${C.line}` }}>
              <div style={{ fontSize: 13, color: C.inkSoft, fontWeight: 600, marginBottom: 4 }}>Подопечный</div>
              <div style={{ fontSize: 14, color: C.ink, fontWeight: 600 }}>{recipient.name}, {recipient.age} лет</div>
              <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                <MapPin size={12} /> {recipient.address}
              </div>
            </div>
          )}
        </Card>

        {/* Карта заботы */}
        {careMap?.completed ? (
          <Card style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: C.ink }}>Карта заботы</div>
              <Pill color="success">Заполнена</Pill>
            </div>
            <CareMapSummary careMap={careMap} />
          </Card>
        ) : (
          <Card style={{ marginBottom: 14, background: '#FBEFD8', border: 'none' }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <AlertTriangle size={20} color={C.warn} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: 13, color: C.ink, lineHeight: 1.5 }}>
                Карта заботы не заполнена. Свяжитесь с семьёй для уточнения деталей.
              </div>
            </div>
          </Card>
        )}

        {/* Кандидаты */}
        {req.status === 'matching' || req.status === 'needs_info' ? (
          <>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.inkSoft, margin: '16px 4px 12px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Подобранные кандидаты ({candidates.length})
            </div>
            {candidates.map(c => (
              <Card key={c.provider.id} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <ProviderCard provider={c.provider} compact />
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 24, fontWeight: 800, color: C.teal, lineHeight: 1 }}>{c.score}</div>
                    <div style={{ fontSize: 11, color: C.inkSoft, fontWeight: 600 }}>БАЛЛ</div>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {c.reasons.map(r => <Pill key={r} color="mint">{r}</Pill>)}
                </div>
              </Card>
            ))}
            <PrimaryBtn onClick={sendToFamily} disabled={candidates.length === 0} icon={Send}>
              Отправить {candidates.length} кандидата семье
            </PrimaryBtn>
          </>
        ) : req.status === 'candidates_sent' ? (
          <Card style={{ background: C.mint, border: 'none' }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>Кандидаты отправлены семье</div>
            <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 6 }}>Ждём выбор семьи. Когда они выберут специалиста, можно будет назначить смену.</div>
          </Card>
        ) : req.status === 'provider_selected' ? (
          <>
            <Card style={{ marginBottom: 14, background: C.mint, border: 'none' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.ink, marginBottom: 6 }}>Семья выбрала специалиста</div>
              <div style={{ fontSize: 13, color: C.inkSoft }}>Назначьте первую смену для запуска работы.</div>
            </Card>
            {(() => {
              const selected = state.providers.find(p => p.id === req.selectedProviderId);
              return selected ? (
                <Card style={{ marginBottom: 14 }}>
                  <ProviderCard provider={selected} compact />
                </Card>
              ) : null;
            })()}
            <PrimaryBtn onClick={() => setShowAssignModal(true)} icon={Calendar}>
              Назначить смену
            </PrimaryBtn>
          </>
        ) : null}
      </div>

      <Modal open={showAssignModal} onClose={() => setShowAssignModal(false)} title="Назначить смену">
        <AssignShiftForm
          req={req}
          state={state}
          setState={setState}
          onDone={() => { setShowAssignModal(false); navigate({ screen: 'coord_desk' }); }}
        />
      </Modal>
    </>
  );
};

const CareMapSummary = ({ careMap }) => (
  <div style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.6 }}>
    <div style={{ marginBottom: 8 }}><strong style={{ color: C.ink }}>Режим:</strong> {careMap.regime}</div>
    {careMap.tasks?.length > 0 && (
      <div style={{ marginBottom: 8 }}>
        <strong style={{ color: C.ink }}>Задачи:</strong>
        <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
          {careMap.tasks.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      </div>
    )}
    {careMap.risks?.length > 0 && (
      <div style={{ marginBottom: 8 }}>
        <strong style={{ color: C.coralDark }}>Риски:</strong>
        <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
          {careMap.risks.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      </div>
    )}
    {careMap.rules && <div><strong style={{ color: C.ink }}>Правила дома:</strong> {careMap.rules}</div>}
  </div>
);

const AssignShiftForm = ({ req, state, setState, onDone }) => {
  // По умолчанию назначаем завтра
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(8, 0, 0, 0);

  const [date, setDate] = useState(tomorrow.toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('14:00');

  const provider = state.providers.find(p => p.id === req.selectedProviderId);

  const create = () => {
    const startAt = new Date(`${date}T${startTime}`).getTime();
    const endAt = new Date(`${date}T${endTime}`).getTime();
    const hours = (endAt - startAt) / 3600000;
    const price = Math.round(hours * provider.hourlyRate);

    const assignment = {
      id: uid('asg'),
      requestId: req.id,
      providerId: provider.id,
      familyConfirmed: false,
      providerConfirmed: false,
      createdAt: Date.now(),
    };

    const recipient = state.recipients.find(r => r.id === req.recipientId);
    const shift = {
      id: uid('sh'),
      assignmentId: assignment.id,
      startAt,
      endAt,
      status: 'confirmed',
      price,
      address: recipient?.address,
    };

    setState(s => ({
      ...s,
      assignments: [...s.assignments, assignment],
      shifts: [...s.shifts, shift],
      requests: s.requests.map(r => r.id === req.id ? { ...r, status: 'active' } : r),
      auditLog: [...s.auditLog, { ts: Date.now(), action: 'shift_assigned', who: 'coordinator', entity: shift.id }],
    }));
    onDone();
  };

  return (
    <div>
      <Card style={{ marginBottom: 16, padding: 14 }}>
        <ProviderCard provider={provider} compact />
      </Card>
      <TextInput label="Дата смены" value={date} onChange={setDate} type="date" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <TextInput label="Начало" value={startTime} onChange={setStartTime} type="time" />
        <TextInput label="Окончание" value={endTime} onChange={setEndTime} type="time" />
      </div>
      {(() => {
        try {
          const h = (new Date(`${date}T${endTime}`).getTime() - new Date(`${date}T${startTime}`).getTime()) / 3600000;
          if (h > 0) {
            return (
              <div style={{ padding: 14, background: C.mint, borderRadius: 12, marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 12, color: C.inkSoft, fontWeight: 600 }}>СТОИМОСТЬ</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: C.ink, marginTop: 2 }}>{fmtMoney(Math.round(h * provider.hourlyRate))}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 12, color: C.inkSoft, fontWeight: 600 }}>ДЛИТЕЛЬНОСТЬ</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: C.ink, marginTop: 2 }}>{h.toFixed(1)} ч</div>
                </div>
              </div>
            );
          }
        } catch (e) {}
        return null;
      })()}
      <PrimaryBtn onClick={create} icon={CheckCircle2}>Назначить смену</PrimaryBtn>
    </div>
  );
};

// ---------- Карточка смены для координатора ----------
const CoordinatorShiftDetail = ({ state, setState, navigate, params }) => {
  const shift = state.shifts.find(s => s.id === params.shiftId);
  if (!shift) return null;
  const a = state.assignments.find(a => a.id === shift.assignmentId);
  const p = state.providers.find(p => p.id === a?.providerId);
  const r = state.requests.find(r => r.id === a?.requestId);
  const f = state.families.find(f => f.id === r?.familyId);
  const recipient = state.recipients.find(rc => rc.id === r?.recipientId);
  const report = state.shiftReports.find(rep => rep.shiftId === shift.id);

  return (
    <>
      <ScreenHeader title="Смена" subtitle={fmtDate(shift.startAt)} onBack={() => navigate({ screen: 'coord_desk' })} />
      <div style={{ padding: '20px 18px 100px' }}>
        <Card style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 17, fontWeight: 700, color: C.ink }}>
                {new Date(shift.startAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}–
                {new Date(shift.endAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div style={{ fontSize: 14, color: C.inkSoft, marginTop: 4 }}>{fmtMoney(shift.price)}</div>
            </div>
            <StatusBadge status={shift.status} />
          </div>
          <div style={{ paddingTop: 14, borderTop: `1px solid ${C.line}` }}>
            <div style={{ fontSize: 12, color: C.inkSoft, fontWeight: 600, marginBottom: 8 }}>УЧАСТНИКИ</div>
            <div style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
              <Briefcase size={16} color={C.inkSoft} style={{ marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: C.ink }}>{p?.name}</div>
                <div style={{ fontSize: 12, color: C.inkSoft }}>Исполнитель</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <Users size={16} color={C.inkSoft} style={{ marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: C.ink }}>{f?.ownerName}</div>
                <div style={{ fontSize: 12, color: C.inkSoft }}>Семья · подопечный {recipient?.name}</div>
              </div>
            </div>
          </div>
        </Card>

        {report && (
          <Card style={{ marginBottom: 14 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700, color: C.ink }}>Отчёт исполнителя</h3>
            {report.checklist.map((t, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0' }}>
                <CheckCircle2 size={16} color={t.done ? C.success : C.inkMute} strokeWidth={2.2} />
                <span style={{ fontSize: 13, color: t.done ? C.ink : C.inkSoft }}>{t.label}</span>
              </div>
            ))}
            {report.comment && (
              <div style={{ marginTop: 12, padding: 12, background: C.cream, borderRadius: 12, fontSize: 13, color: C.ink, lineHeight: 1.6 }}>
                {report.comment}
              </div>
            )}
          </Card>
        )}
      </div>
    </>
  );
};
// ============================================================
// PROVIDER SCREENS — Исполнитель
// ============================================================

const ProviderHome = ({ state, setState, navigate }) => {
  // Текущий исполнитель — первый в списке (для демо)
  const me = state.providers[0];

  const myShifts = state.shifts.filter(s => {
    const a = state.assignments.find(a => a.id === s.assignmentId);
    return a?.providerId === me.id;
  });

  const upcoming = myShifts.filter(s => ['confirmed', 'on_way'].includes(s.status));
  const active = myShifts.find(s => s.status === 'started');
  const completed = myShifts.filter(s => ['report_sent', 'family_confirmed'].includes(s.status));

  return (
    <div style={{ padding: '20px 18px 100px' }}>
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 13, color: C.inkSoft, fontWeight: 500 }}>Здравствуйте,</div>
        <h2 style={{ margin: '2px 0 0', fontSize: 24, fontWeight: 700, color: C.ink }}>{me.name.split(' ')[0]}</h2>
      </div>

      {/* Рейтинг */}
      <Card style={{ marginBottom: 16, background: `linear-gradient(135deg, ${C.teal} 0%, ${C.tealDark} 100%)`, border: 'none', color: C.white }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.85, textTransform: 'uppercase', letterSpacing: 0.6 }}>МОЙ РЕЙТИНГ</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 6 }}>
              <span style={{ fontSize: 32, fontWeight: 800 }}>{me.rating}</span>
              <Star size={20} fill={C.coral} color={C.coral} strokeWidth={0} />
            </div>
            <div style={{ fontSize: 12, opacity: 0.9, marginTop: 4 }}>{me.completedShifts} завершённых смен</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}>
            {me.badges.slice(0, 2).map(b => (
              <div key={b} style={{ fontSize: 11, padding: '4px 10px', background: 'rgba(255,255,255,0.18)', borderRadius: 999, fontWeight: 600 }}>
                {b}
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Активная смена */}
      {active && (
        <Card style={{ marginBottom: 16, background: C.coral, border: 'none', color: C.white }} onClick={() => navigate({ screen: 'provider_shift', shiftId: active.id })}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <PlayCircle size={26} color={C.white} strokeWidth={2.2} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.9, textTransform: 'uppercase', letterSpacing: 0.6 }}>СМЕНА ИДЁТ</div>
              <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>Перейти к экрану смены</div>
            </div>
            <ChevronRight size={20} color={C.white} />
          </div>
        </Card>
      )}

      {/* Предстоящие смены */}
      {upcoming.length > 0 && (
        <>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.inkSoft, margin: '6px 4px 12px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Предстоящие смены
          </div>
          {upcoming.map(s => {
            const a = state.assignments.find(a => a.id === s.assignmentId);
            const r = state.requests.find(r => r.id === a?.requestId);
            const f = state.families.find(f => f.id === r?.familyId);
            const rec = state.recipients.find(rc => rc.id === r?.recipientId);
            return (
              <Card key={s.id} style={{ marginBottom: 12 }} onClick={() => navigate({ screen: 'provider_shift', shiftId: s.id })}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: C.ink }}>{fmtDate(s.startAt)}</div>
                    <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4 }}>
                      {new Date(s.startAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}–
                      {new Date(s.endAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 16, fontWeight: 700, color: C.tealDark }}>{fmtMoney(s.price)}</div>
                    <StatusBadge status={s.status} />
                  </div>
                </div>
                <div style={{ paddingTop: 10, borderTop: `1px solid ${C.line}`, fontSize: 13, color: C.inkSoft }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <Users size={13} /> {rec?.name}, {rec?.age} лет
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                    <MapPin size={13} style={{ marginTop: 2 }} /> {s.address}
                  </div>
                </div>
              </Card>
            );
          })}
        </>
      )}

      {/* Нет смен */}
      {upcoming.length === 0 && !active && (
        <Card style={{ background: C.cream, border: 'none', textAlign: 'center', padding: '32px 18px' }}>
          <Calendar size={36} color={C.inkSoft} strokeWidth={2} style={{ margin: '0 auto 12px' }} />
          <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>Смен пока нет</div>
          <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4 }}>Координатор сообщит, когда появятся новые заказы</div>
        </Card>
      )}

      {/* История */}
      {completed.length > 0 && (
        <>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.inkSoft, margin: '22px 4px 12px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Завершённые смены
          </div>
          {completed.slice(0, 3).map(s => {
            const a = state.assignments.find(a => a.id === s.assignmentId);
            const r = state.requests.find(r => r.id === a?.requestId);
            const f = state.families.find(f => f.id === r?.familyId);
            return (
              <Card key={s.id} style={{ marginBottom: 10 }} onClick={() => navigate({ screen: 'provider_shift', shiftId: s.id })}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <CheckCircle2 size={20} color={C.success} strokeWidth={2.2} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: C.ink }}>{fmtDate(s.startAt)}</div>
                    <div style={{ fontSize: 12, color: C.inkSoft, marginTop: 2 }}>{f?.ownerName} · {fmtMoney(s.price)}</div>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              </Card>
            );
          })}
        </>
      )}
    </div>
  );
};

// ---------- Экран смены исполнителя ----------
const ProviderShiftScreen = ({ state, setState, navigate, params }) => {
  const shift = state.shifts.find(s => s.id === params.shiftId);
  if (!shift) return null;
  const a = state.assignments.find(a => a.id === shift.assignmentId);
  const r = state.requests.find(r => r.id === a?.requestId);
  const f = state.families.find(f => f.id === r?.familyId);
  const recipient = state.recipients.find(rc => rc.id === r?.recipientId);
  const careMap = state.careMaps.find(cm => cm.recipientId === recipient?.id);
  const existingReport = state.shiftReports.find(rep => rep.shiftId === shift.id);

  // Чек-лист из карты заботы или дефолтный
  const defaultChecklist = useMemo(() => {
    if (careMap?.tasks?.length) return careMap.tasks.map(t => ({ label: t, done: false }));
    return [
      { label: 'Гигиена', done: false },
      { label: 'Завтрак / обед', done: false },
      { label: 'Прогулка', done: false },
      { label: 'Контроль самочувствия', done: false },
    ];
  }, [careMap]);

  const [checklist, setChecklist] = useState(existingReport?.checklist || defaultChecklist);
  const [comment, setComment] = useState(existingReport?.comment || '');
  const [mood, setMood] = useState(existingReport?.mood || '');
  const [showReportForm, setShowReportForm] = useState(shift.status === 'started' && !existingReport);

  const startShift = () => {
    setState(s => ({
      ...s,
      shifts: s.shifts.map(sh => sh.id === shift.id ? { ...sh, status: 'started', startedAt: Date.now() } : sh),
      auditLog: [...s.auditLog, { ts: Date.now(), action: 'shift_started', who: 'provider', entity: shift.id }],
    }));
    setShowReportForm(true);
  };

  const toggleTask = (i) => {
    setChecklist(cl => cl.map((t, idx) => idx === i ? { ...t, done: !t.done } : t));
  };

  const finishShift = () => {
    const report = {
      id: uid('rep'),
      shiftId: shift.id,
      checklist,
      comment,
      mood,
      createdAt: Date.now(),
    };
    setState(s => ({
      ...s,
      shifts: s.shifts.map(sh => sh.id === shift.id ? { ...sh, status: 'report_sent', completedAt: Date.now() } : sh),
      shiftReports: existingReport
        ? s.shiftReports.map(rep => rep.shiftId === shift.id ? report : rep)
        : [...s.shiftReports, report],
      auditLog: [...s.auditLog, { ts: Date.now(), action: 'shift_report_sent', who: 'provider', entity: shift.id }],
    }));
    navigate({ screen: 'provider_home' });
  };

  return (
    <>
      <ScreenHeader title="Смена" subtitle={fmtDate(shift.startAt)} onBack={() => navigate({ screen: 'provider_home' })} />
      <div style={{ padding: '20px 18px 100px' }}>
        {/* Шапка смены */}
        <Card style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 17, fontWeight: 700, color: C.ink }}>
                {new Date(shift.startAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}–
                {new Date(shift.endAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div style={{ fontSize: 14, color: C.tealDark, marginTop: 4, fontWeight: 700 }}>{fmtMoney(shift.price)}</div>
            </div>
            <StatusBadge status={shift.status} />
          </div>
          <div style={{ paddingTop: 12, borderTop: `1px solid ${C.line}` }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: C.ink }}>{recipient?.name}, {recipient?.age} лет</div>
            <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
              <MapPin size={14} style={{ marginTop: 2, flexShrink: 0 }} /> {shift.address}
            </div>
          </div>
        </Card>

        {/* Карта заботы — краткий вид */}
        {careMap && shift.status === 'confirmed' && (
          <Card style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: C.mint, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ClipboardList size={15} color={C.tealDark} strokeWidth={2.4} />
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>Карта заботы</div>
            </div>
            <CareMapSummary careMap={careMap} />
          </Card>
        )}

        {/* Кнопка начала смены */}
        {shift.status === 'confirmed' && (
          <PrimaryBtn onClick={startShift} icon={PlayCircle}>Начать смену</PrimaryBtn>
        )}

        {/* Активная смена + отчёт */}
        {(shift.status === 'started' || showReportForm) && (
          <>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.inkSoft, margin: '6px 4px 12px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Чек-лист задач
            </div>
            <Card style={{ marginBottom: 14, padding: 8 }}>
              {checklist.map((t, i) => (
                <div key={i} onClick={() => toggleTask(i)} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '14px 12px', cursor: 'pointer',
                  borderBottom: i < checklist.length - 1 ? `1px solid ${C.line}` : 'none',
                  borderRadius: 12, transition: 'background .15s ease',
                }}
                onMouseDown={e => e.currentTarget.style.background = C.cream}
                onMouseUp={e => e.currentTarget.style.background = 'transparent'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{
                    width: 26, height: 26, borderRadius: 8, flexShrink: 0,
                    background: t.done ? C.success : 'transparent',
                    border: `2px solid ${t.done ? C.success : C.line}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {t.done && <CheckCircle2 size={16} color={C.white} strokeWidth={3} />}
                  </div>
                  <span style={{
                    fontSize: 15, color: t.done ? C.inkSoft : C.ink,
                    textDecoration: t.done ? 'line-through' : 'none',
                    flex: 1,
                  }}>{t.label}</span>
                </div>
              ))}
            </Card>

            <div style={{ fontSize: 14, fontWeight: 700, color: C.inkSoft, margin: '6px 4px 12px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Отчёт смены
            </div>
            <Card style={{ marginBottom: 14 }}>
              <Select
                label="Настроение подопечного"
                value={mood}
                onChange={setMood}
                options={[
                  { value: '', label: 'Выберите...' },
                  { value: '😊 Спокойное', label: '😊 Спокойное' },
                  { value: '🙂 Хорошее', label: '🙂 Хорошее' },
                  { value: '😐 Нейтральное', label: '😐 Нейтральное' },
                  { value: '😔 Грустное', label: '😔 Грустное' },
                  { value: '😣 Беспокойное', label: '😣 Беспокойное' },
                ]}
              />
              <TextInput
                label="Комментарий семье"
                value={comment}
                onChange={setComment}
                placeholder="Как прошёл день, что важно знать семье"
                multiline
              />
            </Card>

            <PrimaryBtn onClick={finishShift} disabled={!checklist.some(t => t.done) || !comment} icon={Send}>
              Завершить смену и отправить отчёт
            </PrimaryBtn>
            {(!checklist.some(t => t.done) || !comment) && (
              <div style={{ fontSize: 12, color: C.inkSoft, textAlign: 'center', marginTop: 10 }}>
                Отметьте хотя бы одну задачу и оставьте комментарий
              </div>
            )}
          </>
        )}

        {(shift.status === 'report_sent' || shift.status === 'family_confirmed') && existingReport && (
          <Card style={{ background: C.mint, border: 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <CheckCircle2 size={24} color={C.success} />
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>Отчёт отправлен</div>
                <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 2 }}>
                  {shift.status === 'family_confirmed' ? 'Семья подтвердила отчёт' : 'Ждём подтверждения семьи'}
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </>
  );
};

// ============================================================
// НИЖНИЙ БАР МЕНЮ — по UI Spec §3
// ============================================================

const BottomBar = ({ role, currentTab, onTab, onSwitchRole }) => {
  const tabs = {
    family: [
      { id: 'home', label: 'Главная', icon: Home },
      { id: 'schedule', label: 'Расписание', icon: Calendar },
      { id: 'chat', label: 'Чат', icon: MessageCircle },
      { id: 'wallet', label: 'Кошелёк', icon: Wallet },
      { id: 'profile', label: 'Профиль', icon: User },
    ],
    coordinator: [
      { id: 'desk', label: 'Стол', icon: Briefcase },
      { id: 'requests', label: 'Заявки', icon: ClipboardList },
      { id: 'shifts', label: 'Смены', icon: Calendar },
      { id: 'people', label: 'Люди', icon: Users },
      { id: 'profile', label: 'Ещё', icon: User },
    ],
    provider: [
      { id: 'orders', label: 'Заказы', icon: ClipboardList },
      { id: 'schedule', label: 'График', icon: Calendar },
      { id: 'chat', label: 'Чат', icon: MessageCircle },
      { id: 'wallet', label: 'Доход', icon: Wallet },
      { id: 'profile', label: 'Профиль', icon: User },
    ],
  };
  const items = tabs[role];

  return (
    <div style={{
      position: 'fixed', bottom: 0, left: 0, right: 0,
      background: C.white, borderTop: `1px solid ${C.line}`,
      display: 'flex', justifyContent: 'space-around',
      padding: '8px 4px 14px', zIndex: 100,
      boxShadow: '0 -2px 18px rgba(11,111,115,0.06)',
    }}>
      {items.map(t => {
        const active = currentTab === t.id;
        const Icon = t.icon;
        return (
          <button key={t.id} onClick={() => onTab(t.id)} style={{
            background: 'none', border: 'none', cursor: 'pointer',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
            color: active ? C.teal : C.inkMute,
            padding: '4px 8px', flex: 1, minWidth: 0,
            transition: 'color .15s ease',
          }}>
            <Icon size={22} strokeWidth={active ? 2.4 : 2} fill={active && t.id === 'home' ? 'none' : 'none'} />
            <span style={{ fontSize: 10.5, fontWeight: active ? 700 : 500 }}>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
};

// ============================================================
// "ЕЩЁ" / ПЕРЕКЛЮЧАТЕЛЬ РОЛИ (для демо)
// ============================================================

const RoleSwitcher = ({ currentRole, onSwitch }) => {
  const roles = [
    { id: 'family', label: 'Семья', icon: Heart, color: C.coral, desc: 'Айгерим Сатпаева' },
    { id: 'coordinator', label: 'Координатор', icon: Briefcase, color: C.teal, desc: 'Операционный стол' },
    { id: 'provider', label: 'Исполнитель', icon: UserCheck, color: C.tealDark, desc: 'Гульнара Ахметова' },
  ];

  return (
    <>
      <ScreenHeader title="Профиль" subtitle="Демо-режим: переключение роли" />
      <div style={{ padding: '20px 18px 100px' }}>
        <div style={{ fontSize: 13, color: C.inkSoft, fontWeight: 600, marginBottom: 12, lineHeight: 1.5 }}>
          В первой версии MVP вы можете переключаться между ролями, чтобы пройти все 3 сквозных сценария: семья создаёт заявку и карту заботы → координатор назначает исполнителя и смену → исполнитель завершает смену и отправляет отчёт.
        </div>
        {roles.map(r => {
          const Icon = r.icon;
          const active = currentRole === r.id;
          return (
            <Card key={r.id} style={{ marginBottom: 12, background: active ? C.mint : C.white, border: `2px solid ${active ? C.teal : C.line}` }} onClick={() => onSwitch(r.id)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: r.color, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon size={24} strokeWidth={2.2} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: C.ink }}>{r.label}</div>
                  <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 2 }}>{r.desc}</div>
                </div>
                {active && <CheckCircle2 size={22} color={C.teal} />}
              </div>
            </Card>
          );
        })}

        <Card style={{ marginTop: 22, background: C.cream, border: 'none' }}>
          <div style={{ fontSize: 13, color: C.inkSoft, lineHeight: 1.6 }}>
            <strong style={{ color: C.ink }}>LumaZabota v1.0 MVP</strong><br />
            Первая рабочая версия. После того как 3 сквозных сценария работают, подключаем кошелёк, качество, партнёров и аналитику.
          </div>
        </Card>
      </div>
    </>
  );
};

// "Заглушки" для остальных вкладок нижнего бара (минимально полезные)
const StubScreen = ({ title, description }) => (
  <>
    <ScreenHeader title={title} />
    <div style={{ padding: '60px 24px 100px', textAlign: 'center' }}>
      <div style={{ width: 80, height: 80, borderRadius: '50%', background: C.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
        <Clock size={36} color={C.inkSoft} strokeWidth={1.8} />
      </div>
      <h2 style={{ margin: '0 0 10px', fontSize: 20, fontWeight: 700, color: C.ink }}>Скоро</h2>
      <p style={{ fontSize: 14, color: C.inkSoft, lineHeight: 1.6, maxWidth: 300, margin: '0 auto' }}>
        {description}
      </p>
    </div>
  </>
);

// Простой экран расписания
const ScheduleScreen = ({ state, role, navigate }) => {
  let myShifts = [];
  if (role === 'family') {
    const fId = state.families[0].id;
    myShifts = state.shifts.filter(sh => {
      const a = state.assignments.find(a => a.id === sh.assignmentId);
      const r = state.requests.find(r => r.id === a?.requestId);
      return r?.familyId === fId;
    });
  } else if (role === 'provider') {
    const pId = state.providers[0].id;
    myShifts = state.shifts.filter(sh => {
      const a = state.assignments.find(a => a.id === sh.assignmentId);
      return a?.providerId === pId;
    });
  } else {
    myShifts = state.shifts;
  }

  return (
    <>
      <ScreenHeader title="Расписание" subtitle={`${myShifts.length} смен(ы) в системе`} />
      <div style={{ padding: '20px 18px 100px' }}>
        {myShifts.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '40px 20px', background: C.cream, border: 'none' }}>
            <Calendar size={36} color={C.inkSoft} strokeWidth={2} style={{ margin: '0 auto 12px' }} />
            <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>Смен пока нет</div>
          </Card>
        ) : (
          myShifts.sort((a, b) => a.startAt - b.startAt).map(s => {
            const a = state.assignments.find(a => a.id === s.assignmentId);
            const p = state.providers.find(p => p.id === a?.providerId);
            const r = state.requests.find(r => r.id === a?.requestId);
            const f = state.families.find(f => f.id === r?.familyId);
            return (
              <Card key={s.id} style={{ marginBottom: 12 }} onClick={() => {
                if (role === 'family') navigate({ screen: 'family_shift_detail', shiftId: s.id });
                else if (role === 'provider') navigate({ screen: 'provider_shift', shiftId: s.id });
                else navigate({ screen: 'coord_shift', shiftId: s.id });
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{fmtDate(s.startAt)}</div>
                    <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 4 }}>
                      {new Date(s.startAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}–
                      {new Date(s.endAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                      {' · '}{role === 'family' ? p?.name : role === 'provider' ? f?.ownerName : `${p?.name} → ${f?.ownerName}`}
                    </div>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              </Card>
            );
          })
        )}
      </div>
    </>
  );
};

// ============================================================
// ROOT APP
// ============================================================

// ---------- Координатор: список всех заявок ----------
const CoordinatorRequestsList = ({ state, navigate }) => (
  <>
    <ScreenHeader title="Все заявки" subtitle={`Всего: ${state.requests.length}`} />
    <div style={{ padding: '20px 18px 100px' }}>
      {state.requests.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: '40px 20px', background: C.cream, border: 'none' }}>
          <ClipboardList size={36} color={C.inkSoft} strokeWidth={2} style={{ margin: '0 auto 12px' }} />
          <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>Заявок пока нет</div>
        </Card>
      ) : (
        state.requests.map(req => {
          const family = state.families.find(f => f.id === req.familyId);
          return (
            <Card key={req.id} style={{ marginBottom: 12 }} onClick={() => navigate({ screen: 'coord_request', requestId: req.id })}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div>
                  <div style={{ fontSize: 12, color: C.inkSoft, fontWeight: 600 }}>{family?.ownerName}</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: C.ink, marginTop: 4 }}>{req.serviceType}</div>
                  <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 2 }}>{req.schedule}</div>
                </div>
                <StatusBadge status={req.status} />
              </div>
            </Card>
          );
        })
      )}
    </div>
  </>
);

// ---------- Координатор: люди (исполнители + семьи) ----------
const CoordinatorPeople = ({ state }) => {
  const [section, setSection] = useState('providers');
  return (
    <>
      <ScreenHeader title="Люди" subtitle="База участников платформы" />
      <div style={{ padding: '16px 18px 100px' }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, background: C.white, padding: 4, borderRadius: 12, border: `1px solid ${C.line}` }}>
          {[{id:'providers',label:`Исполнители (${state.providers.length})`}, {id:'families',label:`Семьи (${state.families.length})`}].map(t => (
            <button key={t.id} onClick={() => setSection(t.id)} style={{
              flex: 1, padding: '10px 8px', borderRadius: 9, border: 'none', cursor: 'pointer',
              background: section === t.id ? C.teal : 'transparent',
              color: section === t.id ? C.white : C.inkSoft,
              fontWeight: 700, fontSize: 13,
            }}>{t.label}</button>
          ))}
        </div>
        {section === 'providers' && state.providers.map(p => (
          <Card key={p.id} style={{ marginBottom: 10 }}>
            <ProviderCard provider={p} compact />
            <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {p.badges.map(b => <Pill key={b} color="mint">{b}</Pill>)}
            </div>
          </Card>
        ))}
        {section === 'families' && state.families.map(f => {
          const rec = state.recipients.find(r => r.familyId === f.id);
          return (
            <Card key={f.id} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: C.coral, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 17, flexShrink: 0 }}>
                  {f.ownerName.split(' ').map(w => w[0]).join('').slice(0, 2)}
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{f.ownerName}</div>
                  <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 2 }}>{f.phone}</div>
                  <div style={{ fontSize: 12, color: C.inkMute, marginTop: 4 }}>{f.city} · {f.district}</div>
                  {rec && <div style={{ fontSize: 12, color: C.inkSoft, marginTop: 6 }}>Подопечный: <strong>{rec.name}, {rec.age} лет</strong></div>}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
};
export default function App() {
  const [state, setState] = useState(null);
  const [view, setView] = useState({ screen: null });
  const [tab, setTab] = useState('home');
  const [loadingStorage, setLoadingStorage] = useState(true);

  // Загрузка состояния
  useEffect(() => {
    const load = async () => {
      try {
        if (typeof window !== 'undefined' && window.storage) {
          const res = await window.storage.get(STORAGE_KEY);
          if (res?.value) {
            setState(JSON.parse(res.value));
            setLoadingStorage(false);
            return;
          }
        }
      } catch (e) {
        // ключа нет — первый запуск
      }
      setState(seedState());
      setLoadingStorage(false);
    };
    load();
  }, []);

  // Сохранение состояния
  useEffect(() => {
    if (!state || loadingStorage) return;
    const save = async () => {
      try {
        if (typeof window !== 'undefined' && window.storage) {
          await window.storage.set(STORAGE_KEY, JSON.stringify(state));
        }
      } catch (e) {
        console.warn('Не удалось сохранить состояние', e);
      }
    };
    save();
  }, [state, loadingStorage]);

  const resetDemo = async () => {
    if (typeof window !== 'undefined' && window.storage) {
      try { await window.storage.delete(STORAGE_KEY); } catch (e) {}
    }
    setState(seedState());
    setView({ screen: null });
    setTab('home');
  };

  if (!state || loadingStorage) {
    return (
      <div style={{ minHeight: '100vh', background: C.cream, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: C.teal, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
            <Heart size={32} color={C.white} fill={C.coral} strokeWidth={0} />
          </div>
          <div style={{ fontSize: 14, color: C.inkSoft }}>Загрузка LumaZabota...</div>
        </div>
      </div>
    );
  }

  const role = state.currentRole;
  const navigate = (v) => setView(v);
  const switchRole = (newRole) => {
    setState(s => ({ ...s, currentRole: newRole }));
    setView({ screen: null });
    if (newRole === 'family') setTab('home');
    if (newRole === 'coordinator') setTab('desk');
    if (newRole === 'provider') setTab('orders');
  };

  // Рендер контента
  const renderContent = () => {
    // Семья
    if (role === 'family') {
      if (view.screen === 'family_new_request') return <FamilyNewRequest state={state} setState={setState} navigate={navigate} />;
      if (view.screen === 'family_request_success') return <FamilyRequestSuccess navigate={navigate} />;
      if (view.screen === 'family_care_map') return <FamilyCareMap state={state} setState={setState} navigate={navigate} />;
      if (view.screen === 'family_request_detail') return <FamilyRequestDetail state={state} setState={setState} navigate={navigate} params={view} />;
      if (view.screen === 'family_shift_detail') return <FamilyShiftDetail state={state} setState={setState} navigate={navigate} params={view} />;
      if (tab === 'home') return <FamilyHome state={state} setState={setState} navigate={navigate} />;
      if (tab === 'schedule') return <ScheduleScreen state={state} role="family" navigate={navigate} />;
      if (tab === 'chat') return <StubScreen title="Чат" description="Семейный чат с координатором и исполнителем подключим на следующем этапе. Сейчас фокус: заявка → карта заботы → подбор → смена → отчёт." />;
      if (tab === 'wallet') return <StubScreen title="Кошелёк" description="Оплаты, резервы и автопополнение подключим в Этапе 5, когда базовый путь смены работает." />;
      if (tab === 'profile') return <RoleSwitcher currentRole={role} onSwitch={switchRole} />;
    }
    // Координатор
    if (role === 'coordinator') {
      if (view.screen === 'coord_request') return <CoordinatorRequestDetail state={state} setState={setState} navigate={navigate} params={view} />;
      if (view.screen === 'coord_shift') return <CoordinatorShiftDetail state={state} setState={setState} navigate={navigate} params={view} />;
      if (tab === 'desk') return <CoordinatorDesk state={state} setState={setState} navigate={navigate} />;
      if (tab === 'requests') return <CoordinatorRequestsList state={state} navigate={navigate} />;
      if (tab === 'shifts') return <ScheduleScreen state={state} role="coordinator" navigate={navigate} />;
      if (tab === 'people') return <CoordinatorPeople state={state} />;
      if (tab === 'profile') return <RoleSwitcher currentRole={role} onSwitch={switchRole} />;
    }
    // Исполнитель
    if (role === 'provider') {
      if (view.screen === 'provider_shift') return <ProviderShiftScreen state={state} setState={setState} navigate={navigate} params={view} />;
      if (tab === 'orders') return <ProviderHome state={state} setState={setState} navigate={navigate} />;
      if (tab === 'schedule') return <ScheduleScreen state={state} role="provider" navigate={navigate} />;
      if (tab === 'chat') return <StubScreen title="Чат" description="Прямая связь с семьёй и координатором — следующий этап. Сейчас фокус: принять смену, выполнить чек-лист, отправить отчёт." />;
      if (tab === 'wallet') return <StubScreen title="Доход" description="Кошелёк, начисления и выплаты подключим в Этапе 5. Сейчас фокус — отчётность по сменам." />;
      if (tab === 'profile') return <RoleSwitcher currentRole={role} onSwitch={switchRole} />;
    }
    return null;
  };

  // Тулбар сверху — лого и сброс демо
  const TopBar = () => (
    <div style={{
      background: C.white, padding: '10px 16px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      borderBottom: `1px solid ${C.line}`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: 10, background: C.teal, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Heart size={17} color={C.coral} fill={C.coral} strokeWidth={0} />
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: C.ink, letterSpacing: -0.2 }}>LumaZabota</div>
          <div style={{ fontSize: 10, color: C.inkMute, fontWeight: 600, marginTop: -2 }}>
            {role === 'family' ? 'Семья' : role === 'coordinator' ? 'Координатор' : 'Исполнитель'}
          </div>
        </div>
      </div>
      <button onClick={resetDemo} style={{
        background: 'transparent', border: `1px solid ${C.line}`,
        color: C.inkSoft, fontSize: 11, padding: '6px 12px', borderRadius: 10,
        cursor: 'pointer', fontWeight: 600,
      }}>Сбросить демо</button>
    </div>
  );

  return (
    <div style={{
      minHeight: '100vh',
      background: C.cream,
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif',
      color: C.ink,
      maxWidth: 520,
      margin: '0 auto',
      position: 'relative',
      boxShadow: '0 0 40px rgba(0,0,0,0.08)',
    }}>
      <style>{`
        * { box-sizing: border-box; }
        button:focus-visible { outline: 2px solid ${C.teal}; outline-offset: 2px; }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}</style>
      <TopBar />
      {renderContent()}
      <BottomBar role={role} currentTab={tab} onTab={(t) => { setTab(t); setView({ screen: null }); }} />
    </div>
  );
}

