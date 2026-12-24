import { useEffect, useCallback, useMemo, useRef, useState } from 'react';
import './App.css';
import { createPortal } from 'react-dom';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { supabase } from './lib/supabase';

import gooseOneArt from './assets/Rashi-2.png';
import gooseTwoArt from './assets/Dyuthi-1.png';
import gooseThreeArt from './assets/Rajni-1.png';
import gooseFourArt from './assets/Goose4.png';
import gooseFiveArt from './assets/Goose5.png';
import gooseSixArt from './assets/Goose6.png';
import gooseSevenArt from './assets/Goose7.png';
import gooseEightArt from './assets/Goose8.png';
import gooseNineArt from './assets/Goose9.png';
import gooseTenArt from './assets/Goose10.png';
import gooseElevenArt from './assets/Goose11.png';
import gooseTwelveArt from './assets/Goose12.png';
import compassArt from './assets/compass.png';

import ratingOneArt from './assets/goosefoot.png';
import ratingTwoArt from './assets/goosefoot.png';
import ratingThreeArt from './assets/goosefoot.png';
import ratingFourArt from './assets/goosefoot.png';
import ratingFiveArt from './assets/goosefoot.png';

import placeOneArt from './assets/snack.png';
import placeTwoArt from './assets/memory.png';
import placeThreeArt from './assets/fun.png';
import placeFourArt from './assets/work.png';

import breadcrumbArt from './assets/breadcrumb.png'; // swap filename to match your image

const menuItems = ['Home', 'Places', 'Map', 'Points', 'Wrapped'];

const gooseGroup = [
  {
    name: 'Goose One',
    short: 'Leader',
    emoji: '🪿',
    art: gooseOneArt,
    traits: ['Tiny backpack', 'Very curious', 'First to explore'],
  },
  {
    name: 'Goose Two',
    short: 'Scout',
    emoji: '🪿',
    art: gooseTwoArt,
    traits: ['Blue scarf', 'Fast runner', 'Spots clues quickly'],
  },
  {
    name: 'Goose Three',
    short: 'Snack Keeper',
    emoji: '🪿',
    art: gooseThreeArt,
    traits: ['Round glasses', 'Loves snacks', 'Knows the route'],
  },
];

const uiGooseNameMap = {
  Rashi: 'Goose One',
  Dyuthi: 'Goose Two',
  Rajni: 'Goose Three',
};

const ratingIcons = [
  { value: 1, label: '1 out of 5', art: ratingOneArt },
  { value: 2, label: '2 out of 5', art: ratingTwoArt },
  { value: 3, label: '3 out of 5', art: ratingThreeArt },
  { value: 4, label: '4 out of 5', art: ratingFourArt },
  { value: 5, label: '5 out of 5', art: ratingFiveArt },
];

const placeTypeOptions = [
  { value: 'cafe', label: 'Cafe', art: placeOneArt },
  { value: 'food', label: 'Food', art: placeTwoArt },
  { value: 'park', label: 'Park', art: placeThreeArt },
  { value: 'shop', label: 'Work', art: placeFourArt },
];

function GooseIcon({ goose, className = '' }) {
  if (goose.art) {
    return <img className={className} src={goose.art} alt={goose.name} draggable="false" />;
  }
  return <span className={className}>{goose.emoji}</span>;
}

function RatingIcon({ item, className = '' }) {
  if (item.art) {
    return <img className={className} src={item.art} alt={item.label} draggable="false" />;
  }
  return <span className={className}>★</span>;
}

// A plain map pin, used until someone picks a place type
const genericPinArt = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
  + '<ellipse cx="32" cy="60" rx="9" ry="2.6" fill="rgba(0,0,0,0.25)"/>'
  + '<path d="M32 59C32 59 14 38.5 14 25a18 18 0 0 1 36 0C50 38.5 32 59 32 59Z" fill="#c89a7d" stroke="#fff7f2" stroke-width="3"/>'
  + '<circle cx="32" cy="25" r="7" fill="#fff7f2"/>'
  + '</svg>'
);
const genericPlaceType = { value: null, label: 'Place', art: genericPinArt };

// Look up a place type; no type yet → the plain pin
function getPlaceType(value) {
  if (!value) return genericPlaceType;
  return placeTypeOptions.find((item) => item.value === value) || placeTypeOptions[0];
}

function PlaceTypeIcon({ placeType, className = '', size }) {
  const match = getPlaceType(placeType);

  const dim = size ? (typeof size === 'number' ? `${size}px` : size) : '100%';

  return (
    <span
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        ...(size ? { width: dim, height: dim } : {}),
      }}
    >
      <img
        src={match.art}
        alt={match.label}
        draggable="false"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: 'block',
        }}
      />
    </span>
  );
}

// ─── LoadingScreen ────────────────────────────────────────────────────────────
// Add/remove entries here to control how many geese run across.
// These are independent of gooseGroup — just use any imported image.
const loadingGeese = [
  { key: 'g1',  art: gooseOneArt },
  { key: 'g2',  art: gooseTwoArt },
  { key: 'g3',  art: gooseThreeArt },
  { key: 'g4',  art: gooseFourArt },
  { key: 'g5',  art: gooseFiveArt },
  { key: 'g6',  art: gooseSixArt },
  { key: 'g7',  art: gooseSevenArt },
  { key: 'g8',  art: gooseEightArt },
  { key: 'g9',  art: gooseNineArt },
  { key: 'g10', art: gooseTenArt },
  { key: 'g11', art: gooseElevenArt },
  { key: 'g12', art: gooseTwelveArt },
];

const STAGGER   = 0.28;  // seconds between each goose
const WALK_DUR  = 2.0;   // seconds for a single goose to cross
const lastStart = (loadingGeese.length - 1) * STAGGER;
const HONK_AT   = lastStart + WALK_DUR * 0.85; // just before last one exits
const DONE_AT   = lastStart + WALK_DUR + 0.4;

function LoadingScreen({ onDone }) {
  const [honk, setHonk] = useState(false);

  useEffect(() => {
    const audio = new Audio('/sounds/HONK.mp3');
    audio.volume = 0.8;

    const honkTimer = setTimeout(() => {
      setHonk(true);
      audio.play().catch(() => {});
    }, HONK_AT * 1000);

    const doneTimer = setTimeout(() => onDone(), DONE_AT * 1000);

    return () => {
      clearTimeout(honkTimer);
      clearTimeout(doneTimer);
      audio.pause();
    };
  }, [onDone]);

  return (
    <div className="loading-screen">
      <div className="loading-track">
        {loadingGeese.map((g, i) => (
          <div
            key={g.key}
            className="loading-goose"
            style={{ animationDelay: `${i * STAGGER}s` }}
          >
            <img src={g.art} alt="goose" className="loading-goose-art" draggable="false" />
          </div>
        ))}
      </div>
      <p className={`loading-honk ${honk ? 'visible' : ''}`}>HONK!</p>
    </div>
  );
}

// ─── Avatar options for sign-up ───────────────────────────────────────────────────
// Add more entries freely — these are independent of gooseGroup
const avatarOptions = [
  { id: 'a1',  art: gooseOneArt,    label: 'Goose 1' },
  { id: 'a2',  art: gooseTwoArt,    label: 'Goose 2' },
  { id: 'a3',  art: gooseThreeArt,  label: 'Goose 3' },
  { id: 'a4',  art: gooseFourArt,   label: 'Goose 4' },
  { id: 'a5',  art: gooseFiveArt,   label: 'Goose 5' },
  { id: 'a6',  art: gooseSixArt,    label: 'Goose 6' },
  { id: 'a7',  art: gooseSevenArt,  label: 'Goose 7' },
  { id: 'a8',  art: gooseEightArt,  label: 'Goose 8' },
  { id: 'a9',  art: gooseNineArt,   label: 'Goose 9' },
  { id: 'a10', art: gooseTenArt,    label: 'Goose 10' },
  { id: 'a11', art: gooseElevenArt, label: 'Goose 11' },
  { id: 'a12', art: gooseTwelveArt, label: 'Goose 12' },
];

const roleOptions = [
  { id: 'leader',       label: 'Leader',       emoji: '👑', desc: 'First to explore, leads the way' },
  { id: 'scout',        label: 'Scout',         emoji: '🔍', desc: 'Spots clues, runs ahead' },
  { id: 'snack_keeper', label: 'Snack Keeper',  emoji: '🥐', desc: 'Knows the best spots to eat' },
  { id: 'waddler',      label: 'Waddler',       emoji: '🪷', desc: 'Takes it slow, enjoys the view' },
];

// Placeholder flocks — replace with real Supabase data when ready
const flockOptions = [
  { id: 'flock_a', name: 'The Wanderers',   emoji: '🌍', desc: 'Exploring far and wide' },
  { id: 'flock_b', name: 'The Nest',         emoji: '🪹', desc: 'Home base crew' },
  { id: 'flock_c', name: 'The Honkers',      emoji: '📣', desc: 'Loud and proud' },
  { id: 'flock_d', name: 'The Snack Squad',  emoji: '🍔', desc: 'Always hungry, always happy' },
];

// ─── Auth helpers ────────────────────────────────────────────────────────────
// ─── Photo storage ───────────────────────────────────────────────────────────
const PHOTO_BUCKET = 'place-photos';
const SIGNED_URL_SECONDS = 60 * 60 * 24; // links stay valid for a day

const safeFileName = (name) => name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);

// Uploads new photos for a place and records them in place_photos.
// Returns the photo objects with their storage path attached.
async function uploadPlacePhotos({ photos, flockId, placeId, userId }) {
  const uploaded = await Promise.all(
    photos.map(async (photo) => {
      const path = `${flockId}/${placeId}/${crypto.randomUUID()}-${safeFileName(photo.name)}`;
      const { error } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(path, photo.file, { contentType: photo.file.type });
      if (error) throw error;
      return { ...photo, path };
    })
  );

  if (uploaded.length > 0) {
    const { error } = await supabase.from('place_photos').insert(
      uploaded.map((p) => ({
        place_id: placeId,
        path: p.path,
        file_name: p.name,
        uploaded_by: userId,
      }))
    );
    if (error) throw error;
  }
  return uploaded;
}

// Supabase Auth needs an email, so usernames map to a fake one.
// "Confirm email" must be OFF in Supabase → Authentication → Providers → Email.
const EMAIL_DOMAIN = 'gaggle.surf';
const usernameToEmail = (u) => `${u.trim().toLowerCase()}@${EMAIL_DOMAIN}`;

function validateUsername(u) {
  if (!/^[a-zA-Z0-9_.-]{3,20}$/.test(u.trim()))
    return 'Username must be 3–20 characters: letters, numbers, _ . -';
  return null;
}

// Loads the signed-in person's profile row + flock (RLS only returns their own flock).
async function loadProfile(authId) {
  const { data: user, error } = await supabase
    .from('users').select('*').eq('auth_id', authId).single();
  if (error || !user) return null;

  let flock = null;
  if (user.flock_id) {
    const { data } = await supabase
      .from('flocks').select('*').eq('id', user.flock_id).single();
    flock = data;
  }

  return {
    user,
    avatar: avatarOptions.find((a) => a.id === user.avatar_id) || avatarOptions[0],
    role:   roleOptions.find((r) => r.id === user.role)        || roleOptions[0],
    flock,
  };
}

function validatePassword(pw) {
  if (pw.length < 8) return 'Password must be at least 8 characters.';
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(pw))
    return 'Password must include at least 1 special character.';
  return null;
}

// ─── SignInScreen ────────────────────────────────────────────────────────────
const FLOCK_EMOJIS = ['🪿', '🌿', '☕', '🍕', '🌊', '⛰️', '🎒', '✨'];

// Creates the auth account — or, if an earlier attempt already created it
// but failed before the profile was made, signs back into it.
async function ensureAuthSession(email, password) {
  const { data: existing } = await supabase.auth.getSession();
  if (existing.session?.user?.email === email) return existing.session;

  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) {
    if (/registered/i.test(error.message)) {
      const { data: si, error: siErr } = await supabase.auth.signInWithPassword({ email, password });
      if (siErr) throw new Error('That username is already taken. Go back and choose another.');
      return si.session;
    }
    throw error;
  }
  if (!data.session) {
    throw new Error('Account created but not signed in — turn off "Confirm email" in Supabase Auth settings.');
  }
  return data.session;
}

// step: 'signin' | 'signup_creds' | 'signup_avatar' | 'signup_role' | 'signup_flock'
function SignInScreen({ onSignIn }) {
  const [step, setStep]           = useState('signin');
  const [username, setUsername]   = useState('');
  const [password, setPassword]   = useState('');
  const [pwError, setPwError]     = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading]     = useState(false);
  const [avatar, setAvatar]       = useState(null);
  const [role, setRole]           = useState(null);
  const [flockMode, setFlockMode]   = useState('create'); // 'create' | 'join'
  const [flockName, setFlockName]   = useState('');
  const [flockEmoji, setFlockEmoji] = useState(FLOCK_EMOJIS[0]);
  const [inviteCode, setInviteCode] = useState('');

  // ── Sign in: Supabase Auth
  const handleSignIn = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setLoading(true); setAuthError('');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: usernameToEmail(username),
        password,
      });
      if (error) {
        setAuthError('Wrong username or password.');
        setLoading(false); return;
      }
      const profile = await loadProfile(data.user.id);
      if (!profile) {
        setAuthError('Signed in, but no Gaggle profile is linked to this account.');
        await supabase.auth.signOut();
        setLoading(false); return;
      }
      onSignIn(profile, { pickFlock: true });
    } catch (err) {
      setAuthError('Something went wrong. Try again.');
    }
    setLoading(false);
  };

  // ── Sign-up step 1: validate credentials
  const handleCredentialsNext = async (e) => {
    e.preventDefault();
    const uErr = validateUsername(username);
    if (uErr) { setPwError(uErr); return; }
    const err = validatePassword(password);
    if (err) { setPwError(err); return; }

    // Check username availability before going any further
    setLoading(true);
    const { data: available, error } = await supabase
      .rpc('username_available', { p_username: username.trim() });
    setLoading(false);

    if (error) { setPwError(error.message); return; }
    if (!available) {
      setPwError('That username is already taken — try a different one.');
      return;
    }

    setPwError('');
    setStep('signup_avatar');
  };

  // ── Sign-up step 4: create auth account, then profile + flock in one step
  const finishSignup = async (rpcName, extraArgs) => {
    setLoading(true); setAuthError('');
    try {
      await ensureAuthSession(usernameToEmail(username), password);
      const { data, error } = await supabase.rpc(rpcName, {
        p_username:  username.trim(),
        p_avatar_id: avatar?.id || 'a1',
        p_role:      role?.id   || 'waddler',
        ...extraArgs,
      });
      if (error) throw error;
      onSignIn({ user: data.user, avatar, role, flock: data.flock });
    } catch (err) {
      setAuthError(err.message || 'Failed to create account.');
    }
    setLoading(false);
  };

  const handleCreateFlock = (e) => {
    e.preventDefault();
    if (!flockName.trim()) return;
    finishSignup('create_profile_new_flock', {
      p_flock_name:  flockName.trim(),
      p_flock_emoji: flockEmoji,
    });
  };

  const handleJoinFlock = (e) => {
    e.preventDefault();
    if (inviteCode.trim().length !== 6) {
      setAuthError('Invite codes are 6 characters.');
      return;
    }
    finishSignup('create_profile_join_flock', { p_invite_code: inviteCode.trim() });
  };

  // ── Shared header geese
  const HeaderGeese = () => (
    <div className="signin-geese">
      {gooseGroup.map((goose) => (
        <div key={goose.name} className="signin-goose-wrap">
          <div className="signin-goose-avatar">
            <GooseIcon goose={goose} className="signin-goose-art" />
          </div>
        </div>
      ))}
    </div>
  );

  // ———————————————————————— SIGN IN
  if (step === 'signin') return (
    <div className="signin-screen">
      <div className="signin-card">
        <HeaderGeese />
        <h1 className="signin-title">The Gaggle</h1>
        <p className="signin-sub">Sign in to start your adventure</p>

        <form className="signin-form" onSubmit={handleSignIn}>
          <label className="signin-field">
            <span>Username</span>
            <input
              type="text"
              placeholder="Your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
          </label>

          <label className="signin-field">
            <span>Password</span>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {authError && <p className="signup-field-error">{authError}</p>}

          <button type="submit" className="signin-button" disabled={!username.trim() || !password || loading}>
            {loading ? 'Checking…' : "Let’s go 🪷"}
          </button>
        </form>

        <p className="signin-switch">
          Don’t have an account?{' '}
          <button
            type="button"
            className="signin-switch-btn"
            onClick={() => { setStep('signup_creds'); setPassword(''); setPwError(''); setAuthError(''); }}
          >
            Sign up
          </button>
        </p>
      </div>
    </div>
  );

  // ———————————————————————— SIGN UP — STEP 1: credentials
  if (step === 'signup_creds') return (
    <div className="signin-screen">
      <div className="signin-card">
        <HeaderGeese />
        <p className="signup-step-label">Step 1 of 4</p>
        <h1 className="signin-title">Create account</h1>
        <p className="signin-sub">Pick a username and a strong password</p>

        <form className="signin-form" onSubmit={handleCredentialsNext}>
          <label className="signin-field">
            <span>Username</span>
            <input
              type="text"
              placeholder="Choose a username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
          </label>

          <label className="signin-field">
            <span>Password</span>
            <input
              type="password"
              placeholder="At least 8 chars + 1 special character"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setPwError(''); }}
            />
            {pwError && <p className="signup-field-error">{pwError}</p>}
          </label>

          <button
            type="submit"
            className="signin-button"
            disabled={!username.trim() || password.length < 1 || loading}
          >
            {loading ? 'Checking…' : 'Next →'}
          </button>
        </form>

        <p className="signin-switch">
          Already have an account?{' '}
          <button type="button" className="signin-switch-btn" onClick={() => setStep('signin')}>
            Sign in
          </button>
        </p>
      </div>
    </div>
  );

  // ———————————————————————— SIGN UP — STEP 2: avatar
  if (step === 'signup_avatar') return (
    <div className="signin-screen">
      <div className="signin-card signin-card--wide">
        <HeaderGeese />
        <p className="signup-step-label">Step 2 of 4</p>
        <h1 className="signin-title">Pick your avatar</h1>
        <p className="signin-sub">Choose the goose that feels like you</p>

        <div className="avatar-picker">
          {avatarOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`avatar-option ${avatar?.id === opt.id ? 'selected' : ''}`}
              onClick={() => setAvatar(opt)}
            >
              <img src={opt.art} alt={opt.label} draggable="false" className="avatar-option-img" />
              <span className="avatar-option-label">{opt.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="signin-button"
          style={{ marginTop: '20px' }}
          disabled={!avatar}
          onClick={() => setStep('signup_role')}
        >
          Next →
        </button>
      </div>
    </div>
  );

  // ———————————————————————— SIGN UP — STEP 3: role
  if (step === 'signup_role') return (
    <div className="signin-screen">
      <div className="signin-card">
        <HeaderGeese />
        <p className="signup-step-label">Step 3 of 4</p>
        <h1 className="signin-title">Pick your role</h1>
        <p className="signin-sub">What kind of goose are you?</p>

        <div className="role-picker">
          {roleOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`role-option ${role?.id === opt.id ? 'selected' : ''}`}
              onClick={() => setRole(opt)}
            >
              <span className="role-option-emoji">{opt.emoji}</span>
              <div className="role-option-copy">
                <span className="role-option-label">{opt.label}</span>
                <span className="role-option-desc">{opt.desc}</span>
              </div>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="signin-button"
          style={{ marginTop: '16px' }}
          disabled={!role}
          onClick={() => setStep('signup_flock')}
        >
          Next →
        </button>
      </div>
    </div>
  );

  // ———————————————————————— SIGN UP — STEP 4: create or join a flock
  return (
    <div className="signin-screen">
      <div className="signin-card">
        <HeaderGeese />
        <p className="signup-step-label">Step 4 of 4</p>
        <h1 className="signin-title">Your flock</h1>
        <p className="signin-sub">Start a new one, or join friends with their code</p>

        <div className="flock-mode-toggle" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={flockMode === 'create'}
            className={`flock-mode-btn ${flockMode === 'create' ? 'active' : ''}`}
            onClick={() => { setFlockMode('create'); setAuthError(''); }}
          >
            Create a flock
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={flockMode === 'join'}
            className={`flock-mode-btn ${flockMode === 'join' ? 'active' : ''}`}
            onClick={() => { setFlockMode('join'); setAuthError(''); }}
          >
            Join with a code
          </button>
        </div>

        {authError && <p className="signup-field-error" style={{ marginBottom: 8 }}>{authError}</p>}

        {flockMode === 'create' ? (
          <form className="signin-form" onSubmit={handleCreateFlock}>
            <label className="signin-field">
              <span>Flock name</span>
              <input
                type="text"
                value={flockName}
                onChange={(e) => setFlockName(e.target.value)}
                maxLength={40}
                placeholder="e.g. Dorm 4B Geese"
                autoFocus
              />
            </label>

            <div className="signin-field">
              <span>Pick an emoji</span>
              <div className="flock-emoji-picker">
                {FLOCK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className={`flock-emoji-option ${flockEmoji === emoji ? 'selected' : ''}`}
                    onClick={() => setFlockEmoji(emoji)}
                    aria-label={`Use ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" className="signin-button" disabled={loading || !flockName.trim()}>
              {loading ? 'Creating…' : 'Create flock'}
            </button>
          </form>
        ) : (
          <form className="signin-form" onSubmit={handleJoinFlock}>
            <label className="signin-field">
              <span>Invite code</span>
              <input
                type="text"
                className="invite-code-input"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                maxLength={6}
                placeholder="K7Q2MX"
                autoCapitalize="characters"
                autoComplete="off"
                autoFocus
              />
            </label>
            <p className="flock-join-hint">
              Ask someone in the flock — their code is on their Home tab.
            </p>
            <button type="submit" className="signin-button" disabled={loading || inviteCode.length !== 6}>
              {loading ? 'Joining…' : 'Join flock'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── FlockPickerScreen ───────────────────────────────────────────────────────
// Shown after sign-in (and from the menu): open one of your flocks,
// make a new one, or join one with an invite code.
// view: 'list' | 'create' | 'join'
function FlockPickerScreen({ currentUser, onPicked, onCancel, cancelLabel }) {
  const [flocks, setFlocks]         = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [view, setView]             = useState('list');
  const [busy, setBusy]             = useState(false);
  const [error, setError]           = useState('');
  const [flockName, setFlockName]   = useState('');
  const [flockEmoji, setFlockEmoji] = useState(FLOCK_EMOJIS[0]);
  const [inviteCode, setInviteCode] = useState('');

  useEffect(() => {
    (async () => {
      const { data, error: err } = await supabase.rpc('my_flocks');
      if (err) setError(err.message);
      const list = data || [];
      setFlocks(list);
      if (list.length === 0) setView('create');
      setListLoading(false);
    })();
  }, []);

  // Run one of the flock functions, then reload the profile with the new flock.
  const runAndOpen = async (rpcName, args) => {
    setBusy(true); setError('');
    try {
      const { error: err } = await supabase.rpc(rpcName, args);
      if (err) throw err;
      const { data: sess } = await supabase.auth.getSession();
      const profile = await loadProfile(sess.session.user.id);
      if (!profile?.flock) throw new Error('Could not open that flock. Try again.');
      onPicked(profile);
    } catch (err) {
      setError(err.message || 'Something went wrong. Try again.');
      setBusy(false);
    }
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!flockName.trim()) return;
    runAndOpen('create_flock', { p_flock_name: flockName.trim(), p_flock_emoji: flockEmoji });
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (inviteCode.trim().length !== 6) { setError('Invite codes are 6 characters.'); return; }
    runAndOpen('join_flock', { p_invite_code: inviteCode.trim() });
  };

  const switchView = (next) => { setView(next); setError(''); };
  const name = currentUser?.user?.username;

  return (
    <div className="signin-screen">
      <div className="signin-card">
        <h1 className="signin-title">{name ? `Hi, ${name}` : 'Your flocks'}</h1>
        <p className="signin-sub">
          {view === 'list'   && 'Which flock are you flying with?'}
          {view === 'create' && 'Start a new flock'}
          {view === 'join'   && 'Join friends with their code'}
        </p>

        {error && <p className="signup-field-error" style={{ marginBottom: 8 }}>{error}</p>}

        {view === 'list' && (
          <>
            {listLoading ? (
              <p className="flock-join-hint">Loading your flocks…</p>
            ) : (
              <div className="flock-pick-list">
                {flocks.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`flock-pick-item ${f.is_active ? 'current' : ''}`}
                    disabled={busy}
                    onClick={() => runAndOpen('switch_flock', { p_flock_id: f.id })}
                  >
                    <span className="flock-pick-emoji">{f.emoji || '🪿'}</span>
                    <span className="flock-pick-copy">
                      <strong>{f.name}</strong>
                      <span>
                        {f.member_count} goose{f.member_count === 1 ? '' : 'e'}
                        {f.is_active ? ' · last opened' : ''}
                      </span>
                    </span>
                    <span className="flock-pick-arrow" aria-hidden="true">→</span>
                  </button>
                ))}
              </div>
            )}

            <div className="flock-mode-toggle" style={{ marginTop: 18 }}>
              <button type="button" className="flock-mode-btn" onClick={() => switchView('create')}>
                + Create a flock
              </button>
              <button type="button" className="flock-mode-btn" onClick={() => switchView('join')}>
                Join with a code
              </button>
            </div>
          </>
        )}

        {view === 'create' && (
          <form className="signin-form" onSubmit={handleCreate}>
            <label className="signin-field">
              <span>Flock name</span>
              <input
                type="text"
                value={flockName}
                onChange={(e) => setFlockName(e.target.value)}
                maxLength={40}
                placeholder="e.g. Dorm 4B Geese"
                autoFocus
              />
            </label>
            <div className="signin-field">
              <span>Pick an emoji</span>
              <div className="flock-emoji-picker">
                {FLOCK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className={`flock-emoji-option ${flockEmoji === emoji ? 'selected' : ''}`}
                    onClick={() => setFlockEmoji(emoji)}
                    aria-label={`Use ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
            <button type="submit" className="signin-button" disabled={busy || !flockName.trim()}>
              {busy ? 'Creating…' : 'Create flock'}
            </button>
          </form>
        )}

        {view === 'join' && (
          <form className="signin-form" onSubmit={handleJoin}>
            <label className="signin-field">
              <span>Invite code</span>
              <input
                type="text"
                className="invite-code-input"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                maxLength={6}
                placeholder="K7Q2MX"
                autoCapitalize="characters"
                autoComplete="off"
                autoFocus
              />
            </label>
            <p className="flock-join-hint">Ask someone in the flock — their code is on their Home tab.</p>
            <button type="submit" className="signin-button" disabled={busy || inviteCode.length !== 6}>
              {busy ? 'Joining…' : 'Join flock'}
            </button>
          </form>
        )}

        <div className="flock-pick-footer">
          {view !== 'list' && flocks.length > 0 && (
            <button type="button" className="flock-pick-link" onClick={() => switchView('list')}>
              ← Back to my flocks
            </button>
          )}
          {onCancel && (
            <button type="button" className="flock-pick-link" onClick={onCancel}>
              {cancelLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Guide goose: first-time tour + corner helper ───────────────────────────
const GUIDE_GOOSE_ART = gooseFourArt; // swap for your own guide drawing later

// Each step: which tab to show, what to spotlight (CSS selector), and what to say.
// A step whose target isn't on screen falls back to a centered bubble.
const TOUR_STEPS = [
  {
    tab: 'Map',
    target: '.globe-map',
    title: 'Welcome to your flock’s world!',
    text: 'Spin the globe, zoom in, and tap anywhere to add a place your flock went.',
  },
  {
    tab: 'Map',
    target: '.place-search',
    title: 'Know where you went?',
    text: 'Search it here and I’ll drop the pin for you, name and all.',
  },
  {
    tab: 'Map',
    target: 'button[title="Set my home"]',
    title: 'Give your goose a home',
    text: 'Your goose waits here. Tag friends in “Who was there” and their geese waddle over to the place.',
  },
  {
    tab: 'Map',
    target: '.menu-toggle',
    title: 'Everything else lives here',
    text: 'Browse Places, check Points, watch your Wrapped, or switch flocks.',
  },
  {
    tab: 'Home',
    target: '.home-invite',
    title: 'Bring your friends',
    text: 'Share this code so they can join your flock. Tap it to copy.',
  },
];

// Tips for the corner helper, by tab
const HELP_TIPS = {
  Home: [
    'Tap your invite code to copy it and send it to friends.',
    'Hover over the geese at the top to see everyone in your flock.',
    'Use the menu to switch between flocks.',
  ],
  Map: [
    'Tap anywhere on the globe to add a place.',
    'Search a place to drop a pin there with its name filled in.',
    'Tap a pin to see it. The friends who went waddle over.',
    '🏠 sets your goose’s home. 📍 adds a place where you’re standing.',
    '🪿 flies to your flock’s places. 🌍 shows the whole world.',
    'Tap a country’s short code to see its full name.',
  ],
  Places: [
    'Every place your flock has logged lives here.',
    'Tap a place to open it on the map.',
  ],
  Points: [
    'Adding a place earns 10 points. Being tagged at one earns 5.',
  ],
  Wrapped: [
    'A look back at everywhere your flock has been, in order.',
  ],
};

const tourSeenKey = (userId) => `gaggle_tour_seen_${userId || 'guest'}`;
function hasSeenTour(userId) {
  try { return localStorage.getItem(tourSeenKey(userId)) === '1'; } catch { return false; }
}
function markTourSeen(userId) {
  try { localStorage.setItem(tourSeenKey(userId), '1'); } catch { /* storage unavailable */ }
}

function GuideTour({ onShowTab, onFinish }) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState(null);       // spotlight box, or null for centered
  const [moving, setMoving] = useState(false);  // goose waddles while the bubble moves
  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;

  // Show the right tab, then find the target and keep tracking it
  useEffect(() => {
    onShowTab(step.tab);
    setMoving(true);
    const stopMoving = setTimeout(() => setMoving(false), 650);

    let tries = 0;
    let timer;
    const measure = () => {
      const el = document.querySelector(step.target);
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
        }
      } else if (tries > 12) {
        setRect(null);
      }
      tries += 1;
      timer = setTimeout(measure, tries < 12 ? 120 : 400);
    };
    measure();
    return () => { clearTimeout(timer); clearTimeout(stopMoving); };
  }, [index]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onFinish();
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(i + 1, TOUR_STEPS.length - 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onFinish]);

  // Where the bubble goes: under the target, above it, or inside a big one
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const bubbleW = Math.min(340, vw - 24);
  const bubbleH = 170;
  const pad = 8;
  let bubbleTop;
  let bubbleLeft;
  if (!rect) {
    bubbleTop = vh / 2 - bubbleH / 2;
    bubbleLeft = vw / 2 - bubbleW / 2;
  } else if (rect.height > vh * 0.45) {
    bubbleTop = rect.top + rect.height / 2 - bubbleH / 2;
    bubbleLeft = rect.left + rect.width / 2 - bubbleW / 2;
  } else if (rect.top + rect.height + pad + bubbleH + 16 < vh) {
    bubbleTop = rect.top + rect.height + pad + 14;
    bubbleLeft = rect.left + rect.width / 2 - bubbleW / 2;
  } else {
    bubbleTop = rect.top - pad - bubbleH - 14;
    bubbleLeft = rect.left + rect.width / 2 - bubbleW / 2;
  }
  bubbleLeft = Math.max(12, Math.min(bubbleLeft, vw - bubbleW - 12));
  bubbleTop = Math.max(12, Math.min(bubbleTop, vh - bubbleH - 12));

  return createPortal(
    <div className="guide-tour" role="dialog" aria-modal="true" aria-label="Gaggle tour">
      {/* Dim everything except the spotlight */}
      {rect ? (
        <div
          className="guide-spotlight"
          style={{
            top: rect.top - pad,
            left: rect.left - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
          }}
        />
      ) : (
        <div className="guide-dim" />
      )}

      <div className="guide-bubble-wrap" style={{ top: bubbleTop, left: bubbleLeft, width: bubbleW }}>
        <img
          src={GUIDE_GOOSE_ART}
          alt=""
          className={`guide-goose ${moving ? 'waddling' : ''}`}
          draggable="false"
        />
        <div className="guide-bubble">
          <p className="guide-step-count">{index + 1} of {TOUR_STEPS.length}</p>
          <h4>{step.title}</h4>
          <p>{step.text}</p>
          <div className="guide-actions">
            <button type="button" className="guide-skip" onClick={onFinish}>Skip</button>
            <div className="guide-nav">
              {index > 0 && (
                <button type="button" className="guide-back" onClick={() => setIndex(index - 1)}>Back</button>
              )}
              <button
                type="button"
                className="guide-next"
                onClick={() => (last ? onFinish() : setIndex(index + 1))}
                autoFocus
              >
                {last ? 'Let’s go!' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

function GuideHelper({ activeTab, onReplayTour }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const tips = HELP_TIPS[activeTab] || HELP_TIPS.Home;

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  return (
    <div className="guide-helper" ref={boxRef}>
      <button
        type="button"
        className={`guide-helper-button ${open ? 'open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label="Help"
        aria-expanded={open}
        title="Need help?"
      >
        <img src={GUIDE_GOOSE_ART} alt="" draggable="false" />
        <span className="guide-helper-q" aria-hidden="true">?</span>
      </button>

      {open && (
        <div className="guide-helper-panel">
          <p className="guide-helper-title">Tips for {activeTab}</p>
          <ul>
            {tips.map((tip) => <li key={tip}>{tip}</li>)}
          </ul>
          <button
            type="button"
            className="guide-helper-replay"
            onClick={() => { setOpen(false); onReplayTour(); }}
          >
            Replay the tour
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  // 'loading' → 'signin' → 'app'
  // Order: signin → loading → app
  // Loading plays AFTER sign-in so the browser autoplay policy is satisfied
  // 'checking' = looking for an existing Supabase session on page load
  const [appScreen, setAppScreen] = useState('checking');
  const [currentUser, setCurrentUser] = useState(null);
  const handleLoadingDone = useCallback(() => setAppScreen('app'), []);
  // First-time tour: starts once per account per device, replayable from the helper
  const [tourOpen, setTourOpen] = useState(false);
  useEffect(() => {
    if (appScreen !== 'app' || !currentUser?.user?.id) return;
    if (hasSeenTour(currentUser.user.id)) return;
    const t = setTimeout(() => setTourOpen(true), 900);
    return () => clearTimeout(t);
  }, [appScreen, currentUser?.user?.id]);

  const handleFinishTour = useCallback(() => {
    markTourSeen(currentUser?.user?.id);
    setTourOpen(false);
  }, [currentUser?.user?.id]);

  const handleTourShowTab = useCallback((tab) => {
    setMenuOpen(false);
    setSelectedPlace(null);
    setActiveTab(tab);
  }, []);

  // Where the flock picker was opened from: 'login' (then play the loading
  // screen) or 'menu' (go straight back into the app).
  const [pickerFrom, setPickerFrom] = useState('login');
  const handleSignIn = useCallback((userData, opts = {}) => {
    setCurrentUser(userData);
    if (opts.pickFlock) {
      setPickerFrom('login');
      setAppScreen('pickflock');
    } else {
      setAppScreen('loading'); // play loading screen after sign-in click
    }
  }, []);

  // Restore session on refresh so people stay signed in
  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          const profile = await loadProfile(data.session.user.id);
          if (profile) {
            setCurrentUser(profile);
            setAppScreen('app');
            return;
          }
        }
      } catch (err) {
        console.error('Session check failed:', err);
      }
      setAppScreen('signin');
    })();
  }, []);

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('Home');
  const [savedPlaces, setSavedPlaces] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);

  const [leaderboardRows, setLeaderboardRows] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [dbMessage, setDbMessage] = useState('');
  const [deletingPlaceId, setDeletingPlaceId] = useState(null);
  const [typeFilter, setTypeFilter] = useState(null);
  const [flockMembers, setFlockMembers] = useState([]);

  // Build a display-ready flock list from DB users in the same flock.
  // Shape matches what the header dropdown expects: name, short, art, traits.
  const displayFlock = useMemo(() => {
    if (!currentUser) return [];

    // Build a points lookup from leaderboardRows (user_id -> total_points)
    const pointsById = {};
    leaderboardRows.forEach((entry) => {
      if (entry.user_id) pointsById[entry.user_id] = entry.total_points;
    });

    const fromDB = flockMembers.map((member) => {
      const av    = avatarOptions.find((a) => a.id === member.avatar_id) || avatarOptions[0];
      const ro    = roleOptions.find((r) => r.id === member.role) || roleOptions[0];
      const isMe  = member.id === currentUser.user?.id;
      const pts   = pointsById[member.id] ?? 0;
      return {
        name:  member.username,
        short: ro.label,
        emoji: '🪿',
        art:   av.art,
        traits: [
          `Role: ${ro.label}`,
          `${pts} point${pts === 1 ? '' : 's'}`,
          ...(isMe ? ['You'] : []),
        ],
        dbId: member.id,
        isMe,
        home: member.home_lat != null && member.home_lng != null
          ? { lat: member.home_lat, lng: member.home_lng }
          : null,
      };
    });

    if (fromDB.length === 0 && currentUser.user) {
      const av  = currentUser.avatar || avatarOptions[0];
      const ro  = currentUser.role   || roleOptions[0];
      const pts = pointsById[currentUser.user.id] ?? 0;
      return [{
        name:  currentUser.user.username,
        short: ro.label,
        emoji: '🪿',
        art:   av.art,
        traits: [`Role: ${ro.label}`, `${pts} point${pts === 1 ? '' : 's'}`, 'You'],
        dbId:  currentUser.user.id,
        isMe:  true,
        home:  null,
      }];
    }

    return fromDB;
  }, [flockMembers, currentUser, leaderboardRows]);

  // Fetch all members of the current user's flock
  const fetchFlockMembers = useCallback(async () => {
    if (!currentUser?.flock?.id) return;
    // Row rules only return you + members of the flock you have open, so no
    // flock filter here (members who have a different flock open still count).
    const { data, error } = await supabase
      .from('users')
      .select('id, username, avatar_id, role, home_lat, home_lng');
    if (!error && data) setFlockMembers(data);
  }, [currentUser]);

  // Save where your goose lives on the globe
  const handleSetHome = useCallback(async ({ lat, lng }) => {
    const { error } = await supabase.rpc('set_my_home', { p_lat: lat, p_lng: lng });
    if (error) {
      setDbMessage(`Couldn't save your home: ${error.message}`);
      return false;
    }
    await fetchFlockMembers();
    return true;
  }, [fetchFlockMembers]);

  // New users lookup: username -> user.id (for flock members)
  const userIdByName = useMemo(() => {
    const lookup = {};
    flockMembers.forEach((member) => {
      lookup[member.username] = member.id;
    });
    return lookup;
  }, [flockMembers]);

  // Reverse lookup: user.id -> username
  const usernameById = useMemo(() => {
    const lookup = {};
    flockMembers.forEach((member) => {
      lookup[member.id] = member.username;
    });
    return lookup;
  }, [flockMembers]);

  const handleMenuItemClick = (item) => {
    setActiveTab(item);
    setMenuOpen(false);
  };

  const [inviteCopied, setInviteCopied] = useState(false);
  const handleCopyInvite = async () => {
    const code = currentUser?.flock?.invite_code;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 1500);
    } catch {
      // clipboard blocked — the code is still visible to copy by hand
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setFlockMembers([]);
    setSavedPlaces([]);
    setLeaderboardRows([]);
    setSelectedPlace(null);
    setActiveTab('Home');
    setMenuOpen(false);
    setAppScreen('signin');
  };

  // Opened a different flock: clear everything from the old one.
  const handleFlockPicked = (profile) => {
    setFlockMembers([]);
    setSavedPlaces([]);
    setLeaderboardRows([]);
    setSelectedPlace(null);
    setTypeFilter(null);
    setDbMessage('');
    setActiveTab('Home');
    setMenuOpen(false);
    setCurrentUser(profile);
    setAppScreen(pickerFrom === 'login' ? 'loading' : 'app');
  };

  const handleOpenFlockPicker = () => {
    setMenuOpen(false);
    setPickerFrom('menu');
    setAppScreen('pickflock');
  };

  // All places for the current flock, with tagged people embedded.
  // RLS also enforces the flock scope server-side.
  const fetchSavedPlaces = async () => {
    if (!currentUser?.flock?.id) return;
    setPlacesLoading(true);

    const { data, error } = await supabase
      .from('places')
      .select('*, place_people(goose_id), place_photos(id, path, file_name)')
      .eq('flock_id', currentUser.flock.id)
      .order('created_at', { ascending: false });

    if (error) {
      setDbMessage(error.message);
      setPlacesLoading(false);
      return;
    }

    // One batch request for every photo's temporary link
    const allPaths = (data || []).flatMap((place) =>
      (place.place_photos || []).map((photo) => photo.path)
    );
    const urlByPath = {};
    if (allPaths.length > 0) {
      const { data: signed, error: signError } = await supabase.storage
        .from(PHOTO_BUCKET)
        .createSignedUrls(allPaths, SIGNED_URL_SECONDS);
      if (signError) setDbMessage(signError.message);
      (signed || []).forEach((item) => {
        if (item.signedUrl) urlByPath[item.path] = item.signedUrl;
      });
    }

    const normalizedPlaces = (data || []).map((place) => ({
      id: `db-${place.id}`,
      dbId: place.id,
      createdAt: place.created_at,
      name: place.name || '',
      review: place.review || '',
      rating: place.rating || 0,
      lat: place.lat,
      lng: place.lng,
      people: (place.place_people || [])
        .map((row) => usernameById[row.goose_id])
        .filter(Boolean),
      photos: (place.place_photos || [])
        .sort((a, b) => a.id - b.id)
        .filter((photo) => urlByPath[photo.path])
        .map((photo) => ({
          id: `photo-${photo.id}`,
          name: photo.file_name || 'photo',
          path: photo.path,
          url: urlByPath[photo.path],
        })),
      fileName: '',
      placeType: place.place_type || null,
    }));

    setSavedPlaces(normalizedPlaces);
    setPlacesLoading(false);
  };

  const fetchLeaderboard = async () => {
    if (!currentUser?.flock?.id) return;
    setLeaderboardLoading(true);

    const { data, error } = await supabase
      .from('flock_leaderboard')
      .select('*')
      .eq('flock_id', currentUser.flock.id)
      .order('total_points', { ascending: false })
      .order('places_visited', { ascending: false });

    if (error) setDbMessage(error.message);
    else setLeaderboardRows(data || []);

    setLeaderboardLoading(false);
  };

  // Runs whenever currentUser is set (sign-in or restored session)
  useEffect(() => {
    fetchFlockMembers();
    fetchLeaderboard();
  }, [fetchFlockMembers]);

  // Load places once flock members are known so names resolve
  useEffect(() => {
    if (flockMembers.length > 0) fetchSavedPlaces();
  }, [flockMembers]);

  const handleSavePlace = async (placeData) => {
    try {
      setDbMessage('');
      const creatorId = currentUser?.user?.id;
      const flockId   = currentUser?.flock?.id;
      if (!creatorId || !flockId) throw new Error('You need to be signed in to a flock to save places.');

      const { data: insertedPlace, error: placeError } = await supabase
        .from('places')
        .insert({
          name: placeData.name || 'Untitled place',
          review: placeData.review || '',
          rating: placeData.rating || 0,
          lat: placeData.lat,
          lng: placeData.lng,
          photo_count: placeData.photos?.length || 0,
          place_type: placeData.placeType || null,
          created_by_goose_id: creatorId,
          flock_id: flockId,
        })
        .select()
        .single();

      if (placeError) throw placeError;

      // Tagged flockmates + always the creator (so they get points)
      const taggedIds = new Set(
        (placeData.people || []).map((name) => userIdByName[name]).filter(Boolean)
      );
      taggedIds.add(creatorId);

      const taggedRows = Array.from(taggedIds)
        .map((id) => ({ place_id: insertedPlace.id, goose_id: id }));

      const { error: peopleError } = await supabase.from('place_people').insert(taggedRows);
      if (peopleError) throw peopleError;

      // Upload photos. If this fails the place is still saved — just warn.
      let savedPhotos = placeData.photos || [];
      try {
        savedPhotos = await uploadPlacePhotos({
          photos: savedPhotos,
          flockId,
          placeId: insertedPlace.id,
          userId: creatorId,
        });
      } catch (photoError) {
        setDbMessage(`Place saved, but photos failed to upload: ${photoError.message}`);
      }

      const creatorName = currentUser.user.username;
      const savedPlaceWithDbId = {
        ...placeData,
        id: `db-${insertedPlace.id}`,
        dbId: insertedPlace.id,
        createdAt: insertedPlace.created_at,
        photos: savedPhotos,
        people: placeData.people?.includes(creatorName)
          ? placeData.people
          : [...(placeData.people || []), creatorName],
        placeType: placeData.placeType || null,
      };

      setSavedPlaces((prev) => [savedPlaceWithDbId, ...prev]);
      setSelectedPlace(savedPlaceWithDbId);
      setActiveTab('Places');
      await fetchLeaderboard();
    } catch (error) {
      setDbMessage(error.message || 'Failed to save place.');
    }
  };

  // Called from PlaceDetailPanel when the user edits and saves a review
  const handleUpdatePlace = async (updatedPlace) => {
    try {
      if (updatedPlace.dbId) {
        const { error } = await supabase
          .from('places')
          .update({ review: updatedPlace.review })
          .eq('id', updatedPlace.dbId);
        if (error) throw error;
      }

      setSavedPlaces((prev) =>
        prev.map((p) =>
          (p.dbId || p.id) === (updatedPlace.dbId || updatedPlace.id) ? updatedPlace : p
        )
      );

      setSelectedPlace(updatedPlace);
    } catch (error) {
      setDbMessage(error.message || 'Failed to update review.');
    }
  };

  const handleDeletePlace = async (place, event) => {
    event.stopPropagation();

    const confirmed = window.confirm(
      `Delete "${place.name || 'Untitled place'}"? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDbMessage('');
      setDeletingPlaceId(place.dbId || place.id);

      if (place.dbId) {
        // Storage files aren't removed by the DB cascade — delete them first
        const paths = (place.photos || []).map((p) => p.path).filter(Boolean);
        if (paths.length > 0) {
          const { error: storageError } = await supabase.storage.from(PHOTO_BUCKET).remove(paths);
          if (storageError) throw storageError;
        }

        const { error: junctionError } = await supabase
          .from('place_people')
          .delete()
          .eq('place_id', place.dbId);

        if (junctionError) throw junctionError;

        const { error: placeDeleteError } = await supabase
          .from('places')
          .delete()
          .eq('id', place.dbId);

        if (placeDeleteError) throw placeDeleteError;
      }

      setSavedPlaces((prev) =>
        prev.filter((item) => (item.dbId || item.id) !== (place.dbId || place.id))
      );

      setSelectedPlace((prev) => {
        if (!prev) return prev;
        return (prev.dbId || prev.id) === (place.dbId || place.id) ? null : prev;
      });

      await fetchLeaderboard();
    } catch (error) {
      setDbMessage(error.message || 'Failed to delete place.');
    } finally {
      setDeletingPlaceId(null);
    }
  };

  const handlePlacardClick = (place) => {
    setSelectedPlace(place);
    setActiveTab('Map');
    setMenuOpen(false);
  };

  const handleOpenMap = () => {
    setSelectedPlace(null);
    setActiveTab('Map');
    setMenuOpen(false);
  };

  const handleFocusPlace = (place) => {
    setSelectedPlace(place);
  };

  if (appScreen === 'checking') return null;
  if (appScreen === 'loading') return <LoadingScreen onDone={handleLoadingDone} />;
  if (appScreen === 'signin') return <SignInScreen onSignIn={handleSignIn} />;
  if (appScreen === 'pickflock') return (
    <FlockPickerScreen
      currentUser={currentUser}
      onPicked={handleFlockPicked}
      onCancel={pickerFrom === 'menu' ? () => setAppScreen('app') : handleSignOut}
      cancelLabel={pickerFrom === 'menu' ? 'Cancel' : 'Sign out'}
    />
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="gaggle-hover-card">
          <div className="avatar-row" aria-label="Gaggle members">
            {displayFlock.map((goose) => (
              <div key={goose.name} className="avatar-chip" title={goose.name}>
                <div className="avatar-icon-box">
                  <GooseIcon goose={goose} className="avatar-icon-art" />
                </div>
              </div>
            ))}
          </div>

          <div className="gaggle-dropdown">
            <p className="gaggle-title">
              {currentUser?.flock ? `${currentUser.flock.emoji || ''} ${currentUser.flock.name}`.trim() : 'The gaggle'}
            </p>
            {currentUser?.flock?.invite_code && (
              <div className="invite-code-row">
                <span>Invite code</span>
                <button type="button" className="invite-code-chip" onClick={handleCopyInvite}>
                  {inviteCopied ? 'Copied!' : currentUser.flock.invite_code}
                </button>
              </div>
            )}
            {displayFlock.map((goose) => (
              <article key={goose.name} className="goose-card">
                <div className="goose-header">
                  <div className="goose-avatar" aria-hidden="true">
                    <div className="goose-avatar-box">
                      <GooseIcon goose={goose} className="goose-avatar-art" />
                    </div>
                  </div>
                  <div className="goose-copy">
                    <h3>{goose.name}</h3>
                    <p>{goose.short}</p>
                  </div>
                </div>
                <ul className="goose-traits">
                  {goose.traits.filter(Boolean).map((trait) => (
                    <li key={trait}>{trait}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>

        <div className="topbar-actions">
        <GuideHelper activeTab={activeTab} onReplayTour={() => setTourOpen(true)} />

        <div className="menu-wrapper">
          <button
            type="button"
            className={`menu-toggle ${menuOpen ? 'open' : ''}`}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span /><span /><span />
          </button>

          {menuOpen && (
            <nav className="dropdown-menu" aria-label="Main navigation">
              {menuItems.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`dropdown-item ${activeTab === item ? 'active' : ''}`}
                  onClick={() => handleMenuItemClick(item)}
                >
                  {item}
                </button>
              ))}
              <button type="button" className="dropdown-item" onClick={handleOpenFlockPicker}>
                Switch flock
              </button>
              <button type="button" className="dropdown-item" onClick={handleSignOut}>
                Sign out
              </button>
            </nav>
          )}
        </div>
        </div>
      </header>

      {tourOpen && <GuideTour onShowTab={handleTourShowTab} onFinish={handleFinishTour} />}

      <main className="main-stage">
        {activeTab === 'Home' ? (
          <section className="home-panel">
            <div className="home-hero">
              <p className="places-kicker">Welcome</p>
              <h2 className="places-title">Home</h2>
              <p className="home-copy">
                Save places from the map, browse them in the Places tab, open any saved placard back on the map, and view the live leaderboard in Points.
              </p>
              {currentUser?.flock?.invite_code && (
                <div className="home-invite">
                  <span>Invite friends to {currentUser.flock.name} with code</span>
                  <button type="button" className="invite-code-chip" onClick={handleCopyInvite}>
                    {inviteCopied ? 'Copied!' : currentUser.flock.invite_code}
                  </button>
                </div>
              )}
            </div>

            <div className="home-grid">
              <article className="home-card">
                <p className="home-card-label">Saved places</p>
                <h3>{savedPlaces.length}</h3>
                <p>Your recorded entries are kept here while you switch tabs.</p>
              </article>

              <article className="home-card">
                <p className="home-card-label">Map</p>
                <button type="button" className="back-to-map-button" onClick={handleOpenMap}>
                  Open Map
                </button>
              </article>

              <article className="home-card">
                <p className="home-card-label">Points</p>
                <button
                  type="button"
                  className="back-to-map-button"
                  onClick={() => {
                    setActiveTab('Points');
                    setMenuOpen(false);
                  }}
                >
                  Open Points
                </button>
              </article>
            </div>
          </section>
        ) : activeTab === 'Places' ? (
          <section className="places-panel">
            <div className="places-header">
              <div>
                <p className="places-kicker">Saved entries</p>
                <h2 className="places-title">Places</h2>
              </div>
              <button type="button" className="back-to-map-button" onClick={handleOpenMap}>
                Back to map
              </button>
            </div>

            {dbMessage ? (
              <div className="places-empty">
                <h3>Database message</h3>
                <p>{dbMessage}</p>
              </div>
            ) : placesLoading ? (
              <div className="places-empty">
                <h3>Loading places...</h3>
                <p>Pulling saved locations from Supabase.</p>
              </div>
            ) : savedPlaces.length === 0 ? (
              <div className="places-empty">
                <h3>No places saved yet</h3>
                <p>Drop a pin on the map, fill in the form, and save it to see it here.</p>
              </div>
            ) : (
              <div className="place-cards-grid">
                {savedPlaces.map((place) => {
                  const placeKey = place.dbId || place.id;
                  const isDeleting = deletingPlaceId === placeKey;

                  return (
                    <article
                      key={placeKey}
                      className="place-placard"
                      style={{ position: 'relative', cursor: 'pointer' }}
                      onClick={() => handlePlacardClick(place)}
                    >
                      <button
                        type="button"
                        className="place-delete-button"
                        aria-label={`Delete ${place.name || 'place'}`}
                        title="Delete place"
                        onClick={(e) => handleDeletePlace(place, e)}
                        onMouseDown={(e) => e.stopPropagation()}
                        disabled={isDeleting}
                      >
                        {isDeleting ? '…' : '×'}
                      </button>

                      <div className="place-placard-top">
                        <div>
                          <p className="place-placard-kicker">Place</p>
                          <h3 className="place-placard-title">{place.name || 'Untitled place'}</h3>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <PlaceTypeIcon placeType={place.placeType} size={50} />
                          <div className="place-placard-rating">
                            {place.rating ? `${place.rating}/5` : '—'}
                          </div>
                        </div>
                      </div>

                      <p className="place-placard-review">{place.review || 'No review added yet.'}</p>

                      <div className="place-placard-meta">
                        <span>{place.people?.length ? place.people.join(', ') : 'No one tagged'}</span>
                        <span>{place.photos?.length || 0} photos</span>
                      </div>

                      {place.photos?.length ? (
                        <div className="place-placard-gallery">
                          {place.photos.slice(0, 3).map((photo) => (
                            <img
                              key={photo.id}
                              src={photo.url}
                              alt={photo.name}
                              className="place-placard-thumb"
                              draggable="false"
                            />
                          ))}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : activeTab === 'Map' ? (
          <section className="map-panel">
            <div className="map-frame">
              <ZoomableMap
                onSavePlace={handleSavePlace}
                onUpdatePlace={handleUpdatePlace}
                focusedPlace={selectedPlace}
                onFocusPlace={handleFocusPlace}
                savedPlaces={typeFilter ? savedPlaces.filter((p) => p.placeType === typeFilter) : savedPlaces}
                typeFilter={typeFilter}
                onClearFilter={() => setTypeFilter(null)}
                flockMembers={displayFlock}
                onSetHome={handleSetHome}
                onFilterType={(type) => { setSelectedPlace(null); setTypeFilter(type); }}
              />

            </div>
          </section>
        ) : activeTab === 'Points' ? (
          <section className="places-panel">
            <div className="places-header">
              <div>
                <p className="places-kicker">Leaderboard</p>
                <h2 className="places-title">Points</h2>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button type="button" className="back-to-map-button" onClick={fetchLeaderboard}>
                  Refresh points
                </button>
                <button type="button" className="back-to-map-button" onClick={handleOpenMap}>
                  Open map
                </button>
              </div>
            </div>

            {dbMessage ? (
              <div className="places-empty">
                <h3>Database message</h3>
                <p>{dbMessage}</p>
              </div>
            ) : leaderboardLoading ? (
              <div className="places-empty">
                <h3>Loading points...</h3>
                <p>Pulling scores from Supabase.</p>
              </div>
            ) : leaderboardRows.length === 0 ? (
              <div className="places-empty">
                <h3>No leaderboard data yet</h3>
                <p>Save a place from the map to push points into the database.</p>
              </div>
            ) : (
              <div className="place-cards-grid">
                {leaderboardRows.map((entry, index) => {
                  // entry may come from flock_leaderboard (has username + user_id)
                  // or old goose_leaderboard (has name)
                  const displayName = entry.username || uiGooseNameMap[entry.name] || entry.name;

                  // Try to match by dbId first, then by name
                  const member = displayFlock.find((m) => m.dbId === entry.user_id)
                    || displayFlock.find((m) => m.name === displayName);

                  // Build a minimal goose-shaped object for GooseIcon
                  const gooseShape = member || {
                    name: displayName,
                    art: (avatarOptions.find((a) => a.id === entry.avatar_id) || avatarOptions[0]).art,
                    emoji: '🪿',
                  };

                  return (
                    <article key={entry.user_id || entry.id || entry.name} className="place-placard" style={{ cursor: 'default' }}>
                      <div className="place-placard-top">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div className="avatar-chip" style={{ marginLeft: 0 }}>
                            <div className="avatar-icon-box">
                              <GooseIcon goose={gooseShape} className="avatar-icon-art" />
                            </div>
                          </div>
                          <div>
                            <p className="place-placard-kicker">Rank #{index + 1}</p>
                            <h3 className="place-placard-title">{displayName}</h3>
                          </div>
                        </div>
                        <div className="place-placard-rating">{entry.total_points} pts</div>
                      </div>

                      <p className="place-placard-review">
                        {displayName} has visited {entry.places_visited} place{entry.places_visited === 1 ? '' : 's'} so far.
                      </p>

                      <div className="place-placard-meta">
                        <span>Total points: {entry.total_points}</span>
                        <span>Places visited: {entry.places_visited}</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : activeTab === 'Wrapped' ? (
          <section className="places-panel">
            <div className="places-header">
              <div>
                <p className="places-kicker">Your journey</p>
                <h2 className="places-title">Map Wrapped</h2>
              </div>
            </div>
            <MapWrapped savedPlaces={savedPlaces} />
          </section>
        ) : null}
      </main>
    </div>
  );
}

// ─── Globe map (MapLibre) ────────────────────────────────────────────────────
// Free OpenStreetMap vector tiles from OpenFreeMap — no API key needed.
const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const HOME_VIEW  = { center: [-97.7386, 30.2869], zoom: 15.2 }; // UT campus
const WORLD_VIEW = { center: [-40, 25], zoom: 1.3 };

// Gaggle's map colors (matched to the original campus map)
const MAP_COLORS = {
  ground:    '#3b2a28',
  ground2:   '#45322f',
  building:  '#df8e99',
  park:      '#7f9d6a',
  water:     '#8fb1b8',
  ice:       '#efe6df',
  road:      '#f2e6d8',
  roadMinor: '#c9b6a8',
  text:      '#f8ede2',
  halo:      '#3b2a28',
  space:     '#21171a',
};

// Country labels: short code by default, full name for the one that was tapped.
const COUNTRY_LABEL_LAYER = /^label_country/;
const COUNTRY_FULL_NAME = ['coalesce', ['get', 'name_en'], ['get', 'name']];
function countryLabelField(expandedName) {
  const short = ['coalesce', ['get', 'iso_a2'], COUNTRY_FULL_NAME];
  if (!expandedName) return short;
  return ['case', ['==', ['get', 'name'], expandedName], COUNTRY_FULL_NAME, short];
}

// Recolor the OpenFreeMap style in Gaggle colors and turn on the globe.
function gaggleStyle(style) {
  const C = MAP_COLORS;
  const layers = style.layers.flatMap((layer) => {
    const l = { ...layer, paint: { ...(layer.paint || {}) }, layout: { ...(layer.layout || {}) } };
    const sl = l['source-layer'] || '';
    const id = l.id || '';

    if (l.type === 'raster' || l.type === 'hillshade') return []; // shaded relief clashes with the palette
    if (/shield|one_way_arrow|hatching/.test(id)) return [];           // road shields, arrows, rail hatching = clutter
    if (l.type === 'background') {
      l.paint['background-color'] = C.ground;
      return [l];
    }
    if (l.type === 'fill') {
      delete l.paint['fill-pattern'];
      if (sl === 'building') {
        l.paint['fill-color'] = C.building;
        l.paint['fill-outline-color'] = C.building;
      } else if (sl === 'water') {
        l.paint['fill-color'] = C.water;
      } else if (/ice|glacier/.test(id)) {
        l.paint['fill-color'] = C.ice;
      } else if (sl === 'park' || /grass|wood|park|forest|pitch|garden|cemetery|golf/.test(id)) {
        l.paint['fill-color'] = C.park;
      } else {
        l.paint['fill-color'] = C.ground2;
      }
      return [l];
    }
    if (l.type === 'fill-extrusion') {
      l.paint['fill-extrusion-color'] = C.building;
      return [l];
    }
    if (l.type === 'line') {
      delete l.paint['line-pattern'];
      if (sl === 'transportation') {
        if (/casing/.test(id)) l.paint['line-color'] = C.ground;
        else if (/minor|service|path|track|pedestrian|footway|cycle/.test(id)) l.paint['line-color'] = C.roadMinor;
        else l.paint['line-color'] = C.road;
      } else if (sl === 'waterway') {
        l.paint['line-color'] = C.water;
      } else if (sl === 'boundary') {
        l.paint['line-color'] = 'rgba(242, 230, 216, 0.45)';
      } else if (sl === 'building') {
        l.paint['line-color'] = C.building;
      } else if (sl === 'park') {
        l.paint['line-color'] = C.park;
      }
      return [l];
    }
    if (l.type === 'symbol' && l.layout['text-field'] !== undefined) {
      l.paint['text-color'] = /water|ocean|sea|lake|bay|river/.test(id) ? '#eef5f6' : C.text;
      l.paint['text-halo-color'] = C.halo;
      l.paint['text-halo-width'] = 1.2;
      l.paint['text-halo-blur'] = 0.4;
    }
    if (COUNTRY_LABEL_LAYER.test(id)) {
      // Two-letter code (US, FR…) until tapped; see countryLabelField()
      l.layout['text-field'] = countryLabelField(null);
      l.layout['text-size'] = ['interpolate', ['linear'], ['zoom'], 1, 9, 4, 11, 8, 13];
      l.layout['text-letter-spacing'] = 0.12;
      l.paint['text-color'] = C.text;
      l.paint['text-opacity'] = 0.9;
    } else if (id === 'label_state') {
      l.layout['text-size'] = ['interpolate', ['linear'], ['zoom'], 5, 8, 8, 11];
      l.paint['text-color'] = 'rgba(248, 237, 226, 0.7)';
    } else if (/^water_name/.test(id)) {
      l.paint['text-color'] = 'rgba(238, 245, 246, 0.85)';
    }
    return [l];
  });

  return {
    ...style,
    layers,
    projection: { type: 'globe' },
    sky: {
      'sky-color': '#f3c9c0',
      'horizon-color': '#f7ddd2',
      'fog-color': '#f7ddd2',
      'sky-horizon-blend': 0.5,
      'horizon-fog-blend': 0.8,
      'fog-ground-blend': 0.95,
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.85, 4, 0.6, 7, 0],
    },
  };
}

// Puts React content on the map at a coordinate (follows the globe as it spins).
function MapMarker({ map, lat, lng, raised = false, children }) {
  const [el] = useState(() => {
    const div = document.createElement('div');
    div.className = 'gaggle-marker';
    return div;
  });
  const markerRef = useRef(null);

  useEffect(() => {
    const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
      .setLngLat([lng, lat])
      .addTo(map);
    markerRef.current = marker;
    return () => marker.remove();
  }, [map]);

  useEffect(() => { markerRef.current?.setLngLat([lng, lat]); }, [lat, lng]);
  useEffect(() => { el.style.zIndex = raised ? '3' : '1'; }, [raised]);

  return createPortal(children, el);
}

// A popup bubble on the map whose contents are React.
function MapPopup({ map, lat, lng, children }) {
  const [el] = useState(() => document.createElement('div'));
  const popupRef = useRef(null);

  useEffect(() => {
    const popup = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      anchor: 'bottom',
      offset: [0, -66],
      maxWidth: 'none',
      className: 'gaggle-popup',
    })
      .setDOMContent(el)
      .setLngLat([lng, lat])
      .addTo(map);
    popupRef.current = popup;
    return () => popup.remove();
  }, [map]);

  useEffect(() => { popupRef.current?.setLngLat([lng, lat]); }, [lat, lng]);

  return createPortal(children, el);
}

// Distance between two points on Earth, in km
function distanceKm(a, b) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

const FLY_OVER_KM = 150; // farther than this, a goose flies instead of waddling

// One goose on the globe. Give it a target and it waddles (or flies) there.
function WalkingGoose({ map, goose, target, offset = [0, 0] }) {
  const [el] = useState(() => {
    const div = document.createElement('div');
    div.className = 'gaggle-marker goose-walker-root';
    return div;
  });
  const markerRef = useRef(null);
  const posRef = useRef(null);       // where the goose is right now
  const offsetRef = useRef(offset);  // its current pixel offset

  useEffect(() => {
    const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' });
    markerRef.current = marker;
    return () => marker.remove();
  }, [map]);

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;

    // No home and not at a pin: hide (it stays where it was for next time)
    if (!target) {
      el.style.visibility = 'hidden';
      return;
    }
    el.style.visibility = 'visible';

    // First appearance: pop in at the target
    if (!posRef.current) {
      posRef.current = { ...target };
      offsetRef.current = offset;
      marker.setLngLat([target.lng, target.lat]).setOffset(offset).addTo(map);
      el.classList.add('arriving');
      const t = setTimeout(() => el.classList.remove('arriving'), 450);
      return () => clearTimeout(t);
    }

    const from = { ...posRef.current };
    const fromOffset = offsetRef.current;
    const km = distanceKm(from, target);
    const moved = km > 0.005 || fromOffset[0] !== offset[0] || fromOffset[1] !== offset[1];
    if (!moved) return;

    const flying = km > FLY_OVER_KM;
    const duration = flying ? 2400 : Math.min(2200, 900 + 450 * Math.log10(1 + km * 20));

    // Face the way it's heading (on screen)
    const a = map.project([from.lng, from.lat]);
    const b = map.project([target.lng, target.lat]);
    const dx = (b.x + offset[0]) - (a.x + fromOffset[0]);
    if (Math.abs(dx) > 2) el.classList.toggle('facing-left', dx < 0);

    el.classList.add(flying ? 'flying' : 'walking');

    let dLng = target.lng - from.lng;
    if (dLng > 180) dLng -= 360;
    if (dLng < -180) dLng += 360;

    const start = performance.now();
    let frame;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; // ease in-out
      let lng = from.lng + dLng * e;
      lng = ((lng + 540) % 360) - 180;
      const lat = from.lat + (target.lat - from.lat) * e;
      const lift = flying ? Math.sin(Math.PI * t) * 70 : 0;
      const ox = fromOffset[0] + (offset[0] - fromOffset[0]) * e;
      const oy = fromOffset[1] + (offset[1] - fromOffset[1]) * e - lift;

      marker.setLngLat([lng, lat]).setOffset([ox, oy]);
      posRef.current = { lat, lng };
      offsetRef.current = [ox, fromOffset[1] + (offset[1] - fromOffset[1]) * e];

      if (t < 1) frame = requestAnimationFrame(step);
      else el.classList.remove('walking', 'flying');
    };
    frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
      el.classList.remove('walking', 'flying');
    };
  }, [map, target?.lat, target?.lng, offset[0], offset[1]]);

  return createPortal(
    <div className="goose-walker" title={goose.name}>
      <div className="goose-walker-body">
        <GooseIcon goose={goose} className="goose-walker-art" />
      </div>
      <div className="goose-walker-shadow" />
    </div>,
    el
  );
}

// Free OpenStreetMap place search (Photon by komoot). Fair use: we only
// search after typing pauses, cancel stale requests and cache answers.
const PLACE_SEARCH_URL = 'https://photon.komoot.io/api/';
const placeSearchCache = new Map();

// How close to zoom for each kind of result
function zoomForResult(props) {
  const t = props.type;
  if (t === 'country') return 4.5;
  if (t === 'state') return 6.5;
  if (t === 'county' || t === 'district') return 9;
  if (t === 'city' || t === 'town') return 12;
  if (t === 'village' || t === 'locality') return 13.5;
  if (t === 'street') return 16;
  return 17;
}

function describeResult(props) {
  const parts = [props.street && props.housenumber ? `${props.housenumber} ${props.street}` : props.street,
    props.city || props.county, props.state, props.country];
  return [...new Set(parts.filter(Boolean))].filter((p) => p !== props.name).join(', ');
}

function PlaceSearch({ map, savedPlaces = [], onPickPlace, onOpenSaved, onFilterType }) {
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef(null);

  const query = text.trim();

  // Your flock's places that match, shown first
  const savedMatches = useMemo(() => {
    if (query.length < 2) return [];
    const q = query.toLowerCase();
    return savedPlaces
      .filter((p) => (p.name || '').toLowerCase().includes(q))
      .slice(0, 3);
  }, [query, savedPlaces]);

  // "Cafe" / "Food" / "Park" / "Work" → offer to show only that type
  const typeMatch = useMemo(() => {
    if (query.length < 3) return null;
    const q = query.toLowerCase();
    return placeTypeOptions.find((o) => o.label.toLowerCase().startsWith(q) || o.value.startsWith(q)) || null;
  }, [query]);

  // World search, after a short pause in typing
  useEffect(() => {
    if (query.length < 3) { setResults([]); setLoading(false); return; }

    const center = map?.getCenter();
    const zoom = map?.getZoom() ?? 0;
    const bias = center && zoom > 3 ? `&lat=${center.lat.toFixed(3)}&lon=${center.lng.toFixed(3)}` : '';
    const url = `${PLACE_SEARCH_URL}?q=${encodeURIComponent(query)}&limit=6&lang=en${bias}`;

    if (placeSearchCache.has(url)) { setResults(placeSearchCache.get(url)); setLoading(false); return; }

    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`search ${res.status}`);
        const data = await res.json();
        const seen = new Set();
        const list = (data.features || []).map((f) => {
          const [lng, lat] = f.geometry.coordinates;
          const props = f.properties || {};
          const name = props.name || [props.housenumber, props.street].filter(Boolean).join(' ') || props.city || 'Unnamed place';
          return { key: `${props.osm_type}${props.osm_id}`, lat, lng, name, detail: describeResult({ ...props, name }), zoom: zoomForResult(props) };
        }).filter((r) => {
          const k = `${r.name}|${r.detail}`;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
        placeSearchCache.set(url, list);
        setResults(list);
      } catch (err) {
        if (err.name !== 'AbortError') setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);

    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);

  // One flat list for arrow keys: type filter, saved places, then the world
  const options = [
    ...(typeMatch && onFilterType ? [{ kind: 'type', key: `type-${typeMatch.value}`, item: typeMatch }] : []),
    ...savedMatches.map((p) => ({ kind: 'saved', key: `saved-${p.dbId || p.id}`, item: p })),
    ...results.map((r) => ({ kind: 'world', key: `world-${r.key}`, item: r })),
  ];

  useEffect(() => { setActive(0); }, [query, results.length, savedMatches.length]);

  // Close when tapping elsewhere
  useEffect(() => {
    const onDown = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);

  const choose = (option) => {
    if (!option) return;
    if (option.kind === 'type') onFilterType(option.item.value);
    else if (option.kind === 'saved') onOpenSaved(option.item);
    else onPickPlace(option.item);
    setText('');
    setResults([]);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, options.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Escape') setOpen(false);
  };

  const showList = open && query.length >= 2 && (options.length > 0 || loading || query.length >= 3);

  return (
    <form
      ref={boxRef}
      className="map-search-form place-search"
      onSubmit={(e) => { e.preventDefault(); choose(options[active]); }}
    >
      {showList && (
        <div className="place-search-results" role="listbox">
          {options.map((option, i) => (
            <button
              key={option.key}
              type="button"
              role="option"
              aria-selected={i === active}
              className={`place-search-option ${i === active ? 'active' : ''}`}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(option)}
            >
              {option.kind === 'type' && (
                <>
                  <PlaceTypeIcon placeType={option.item.value} size={26} />
                  <span className="place-search-text">
                    <strong>Show only {option.item.label} places</strong>
                    <span>Filter the map</span>
                  </span>
                </>
              )}
              {option.kind === 'saved' && (
                <>
                  <PlaceTypeIcon placeType={option.item.placeType} size={26} />
                  <span className="place-search-text">
                    <strong>{option.item.name || 'Untitled place'}</strong>
                    <span>Your flock's place</span>
                  </span>
                </>
              )}
              {option.kind === 'world' && (
                <>
                  <span className="place-search-pin" aria-hidden="true">📍</span>
                  <span className="place-search-text">
                    <strong>{option.item.name}</strong>
                    {option.item.detail && <span>{option.item.detail}</span>}
                  </span>
                </>
              )}
            </button>
          ))}
          {loading && <div className="place-search-note">Searching…</div>}
          {!loading && options.length === 0 && query.length >= 3 && (
            <div className="place-search-note">No places found</div>
          )}
          <div className="place-search-credit">Search © OpenStreetMap · Photon</div>
        </div>
      )}

      <input
        type="text"
        className="map-search-input"
        placeholder="Search a place to pin"
        value={text}
        onChange={(e) => { setText(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        aria-label="Search for a place to pin"
        autoComplete="off"
      />
      <button type="submit" className="map-search-button" aria-label="Search">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 1 1-14 0a7 7 0 0 1 14 0Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </form>
  );
}

// ─── MapWrapped ────────────────────────────────────────────────────────────
function MapWrapped({ savedPlaces = [] }) {
  const containerRef = useRef(null);
  const [dims, setDims] = useState({ width: 600, height: 480 });

  // Oldest → newest, so "Start" is the first place and "Latest" the newest
  // Oldest → newest, with each place's spot scaled into the box around all of
  // them (relX / relY run 0–1, north at the top).
  const places = useMemo(() => {
    const sorted = savedPlaces
      .filter((p) => p.lat != null && p.lng != null)
      .sort((a, b) => String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? '')));
    if (sorted.length === 0) return [];
    const lats = sorted.map((p) => p.lat);
    const lngs = sorted.map((p) => p.lng);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
    const latSpan = maxLat - minLat || 1;
    const lngSpan = maxLng - minLng || 1;
    return sorted.map((p) => ({
      ...p,
      relX: maxLng === minLng ? 0.5 : (p.lng - minLng) / lngSpan,
      relY: maxLat === minLat ? 0.5 : (maxLat - p.lat) / latSpan,
    }));
  }, [savedPlaces]);

  useEffect(() => {
    const measure = () => {
      if (containerRef.current) {
        const { width } = containerRef.current.getBoundingClientRect();
        const n = places.length;
        // Give more vertical room the more places there are
        const minH = Math.max(420, width * 0.62, n * 90);
        setDims({ width, height: minH });
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [places.length]);

  if (places.length === 0) {
    return (
      <div className="wrapped-empty">
        <span className="wrapped-empty-icon">🗺️</span>
        <p className="wrapped-empty-text">No places saved yet — start exploring and your journey will appear here.</p>
      </div>
    );
  }

  const PAD  = 56;
  const LEG  = 28; // legend strip height
  const W    = dims.width  - PAD * 2;
  const H    = dims.height - PAD * 2;
  const TOTAL_H = dims.height + LEG;

  const cx = (relX) => PAD + relX * W;
  const cy = (relY) => PAD + relY * H;

  // Raw positions
  const rawPts = places.map((p) => ({ x: cx(p.relX), y: cy(p.relY) }));

  // Force-spread: push every pair of points apart until MIN_DIST is satisfied.
  // Use a strong repulsion multiplier so clusters really separate.
  const MIN_DIST = 110; // px — increase this to spread more
  const ITER     = 200;
  const pts      = rawPts.map((p) => ({ ...p }));

  for (let iter = 0; iter < ITER; iter++) {
    let moved = false;
    for (let a = 0; a < pts.length; a++) {
      for (let b = a + 1; b < pts.length; b++) {
        const dx   = pts[b].x - pts[a].x;
        const dy   = pts[b].y - pts[a].y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
        if (dist < MIN_DIST) {
          // Push each point the full gap — stronger than splitting half/half
          const gap = MIN_DIST - dist;
          const nx  = dx / dist;
          const ny  = dy / dist;
          pts[a].x -= nx * gap * 0.6;
          pts[a].y -= ny * gap * 0.6;
          pts[b].x += nx * gap * 0.6;
          pts[b].y += ny * gap * 0.6;
          moved = true;
        }
      }
    }
    // Soft clamp — bounce off edges so points don't pile at the border
    pts.forEach((p) => {
      if (p.x < PAD)        { p.x = PAD        + (PAD - p.x)        * 0.3; }
      if (p.x > PAD + W)    { p.x = PAD + W    - (p.x - PAD - W)   * 0.3; }
      if (p.y < PAD)        { p.y = PAD        + (PAD - p.y)        * 0.3; }
      if (p.y > PAD + H)    { p.y = PAD + H    - (p.y - PAD - H)   * 0.3; }
      // Hard clamp last
      p.x = Math.max(PAD, Math.min(PAD + W, p.x));
      p.y = Math.max(PAD, Math.min(PAD + H, p.y));
    });
    if (!moved) break;
  }

  // Smooth cubic bezier path
  const pathD = pts.length === 1 ? '' : pts.reduce((acc, p, i) => {
    if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    const prev = pts[i - 1];
    const cp1x = (prev.x + (p.x - prev.x) * 0.45).toFixed(1);
    const cp2x = (prev.x + (p.x - prev.x) * 0.55).toFixed(1);
    return `${acc} C ${cp1x} ${prev.y.toFixed(1)}, ${cp2x} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }, '');

  // Breadcrumb positions along segments
  const CRUMB_SPACING = 32;
  const CRUMB_SIZE    = 100;
  const crumbs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i].x, ay = pts[i].y;
    const bx = pts[i+1].x, by = pts[i+1].y;
    const dist = Math.sqrt((bx-ax)**2 + (by-ay)**2);
    const steps = Math.floor(dist / CRUMB_SPACING);
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      crumbs.push({ x: ax + (bx-ax)*t, y: ay + (by-ay)*t });
    }
  }

  const getDot = (i, total) => {
    if (i === 0)         return { color: '#c89a7d', r: 12 };
    if (i === total - 1) return { color: '#f47a5c', r: 12 };
    return                      { color: '#9b8ec4', r: 8  };
  };

  return (
    <div className="wrapped-canvas" ref={containerRef} style={{ height: TOTAL_H }}>
      <svg width={dims.width} height={TOTAL_H} className="wrapped-svg">
        <defs>
          <linearGradient id="wtrail" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%"   stopColor="#c89a7d" stopOpacity="1" />
            <stop offset="50%"  stopColor="#b07bc4" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#f47a5c" stopOpacity="1" />
          </linearGradient>
          <filter id="wdrop">
            <feDropShadow dx="0" dy="3" stdDeviation="5" floodColor="rgba(0,0,0,0.13)" />
          </filter>
          <filter id="wglow">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        {/* Dot grid background */}
        {Array.from({ length: Math.ceil(dims.height / 30) + 1 }).map((_, row) =>
          Array.from({ length: Math.ceil(dims.width / 30) + 1 }).map((_, col) => (
            <circle key={`g${row}-${col}`} cx={col*30} cy={row*30} r={1.3} fill="rgba(176,123,100,0.09)" />
          ))
        )}

        {/* Glow halo behind trail */}
        {pathD && (
          <path d={pathD} fill="none" stroke="url(#wtrail)"
            strokeWidth="14" strokeLinecap="round" opacity="0.13" />
        )}

        {/* Main dashed trail */}
        {pathD && (
          <path d={pathD} fill="none" stroke="url(#wtrail)"
            strokeWidth="2.5" strokeLinecap="round" strokeDasharray="9 6" opacity="0.9" />
        )}

        {/* Breadcrumb images */}
        {crumbs.map((c, i) => (
          <image key={i} href={breadcrumbArt}
            x={c.x - CRUMB_SIZE/2} y={c.y - CRUMB_SIZE/2}
            width={CRUMB_SIZE} height={CRUMB_SIZE} opacity="0.72" />
        ))}

        {/* Stops */}
        {places.map((place, i) => {
          // Use the spread-out position so dots line up with the trail
          const x   = pts[i].x;
          const y   = pts[i].y;
          const dt  = getDot(i, places.length);
          const art = getPlaceType(place.placeType).art;
          const raw = place.name || 'Untitled';
          const lbl = raw.length > 16 ? raw.slice(0, 15) + '…' : raw;
          const lblW = Math.max(lbl.length * 6.6 + 16, 40);

          return (
            <g key={place.dbId || place.id} filter="url(#wdrop)">
              {/* Animated pulse on latest */}
              {i === places.length - 1 && (
                <circle cx={x} cy={y} r={dt.r + 8} fill={dt.color} opacity="0.14">
                  <animate attributeName="r" values={`${dt.r+4};${dt.r+18};${dt.r+4}`} dur="2.6s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.2;0.04;0.2" dur="2.6s" repeatCount="indefinite" />
                </circle>
              )}

              {/* Halo */}
              <circle cx={x} cy={y} r={dt.r + 7} fill={dt.color} opacity="0.14" />
              {/* White ring */}
              <circle cx={x} cy={y} r={dt.r + 3} fill="white" />
              {/* Filled dot */}
              <circle cx={x} cy={y} r={dt.r} fill={dt.color} />
              {/* Stop number */}
              <text x={x} y={y + 4} textAnchor="middle"
                fontSize="9" fontWeight="800" fill="white" fontFamily="Inter, sans-serif">
                {i + 1}
              </text>

              {/* Type icon */}
              <image href={art} x={x-12} y={y - dt.r - 32} width={24} height={24} />

              {/* Label pill */}
              <rect x={x - lblW/2} y={y + dt.r + 5} width={lblW} height={17}
                rx={8.5} fill="rgba(255,252,250,0.95)"
                stroke="rgba(200,154,125,0.28)" strokeWidth="1" />
              <text x={x} y={y + dt.r + 16} textAnchor="middle"
                fontSize="10" fontWeight="600" fill="#6d5347" fontFamily="Inter, sans-serif">
                {lbl}
              </text>
            </g>
          );
        })}

        {/* Legend */}
        <g transform={`translate(${PAD}, ${dims.height + 10})`}>
          <circle cx={6} cy={6} r={6} fill="#c89a7d" />
          <text x={16} y={10} fontSize="10" fill="#9b7d70" fontFamily="Inter, sans-serif" fontWeight="600">Start</text>
          <circle cx={68} cy={6} r={6} fill="#f47a5c" />
          <text x={78} y={10} fontSize="10" fill="#9b7d70" fontFamily="Inter, sans-serif" fontWeight="600">Latest</text>
          <circle cx={134} cy={6} r={6} fill="#9b8ec4" />
          <text x={144} y={10} fontSize="10" fill="#9b7d70" fontFamily="Inter, sans-serif" fontWeight="600">Stop</text>
          <text x={W} y={10} fontSize="10" fill="#b08979" fontFamily="Inter, sans-serif" textAnchor="end">
            {places.length} place{places.length === 1 ? '' : 's'} visited
          </text>
        </g>
      </svg>
    </div>
  );
}
// ─── Place detail left-panel ──────────────────────────────────────────────────
function PlaceDetailPanel({ place, onClose, onUpdatePlace, flockMembers = [] }) {
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [editingReview, setEditingReview] = useState(false);
  const [reviewDraft, setReviewDraft] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setGalleryIndex(0);
    setEditingReview(false);
    setReviewDraft('');
  }, [place?.dbId, place?.id]);

  if (!place) return null;

  const match = getPlaceType(place.placeType);
  const activePhoto = place.photos?.length > 0
    ? place.photos[Math.min(galleryIndex, place.photos.length - 1)]
    : null;

  const handleStartEdit = () => {
    setReviewDraft('');
    setEditingReview(true);
  };

  const handleSaveReview = async () => {
    if (!reviewDraft.trim()) return;
    setSaving(true);
    const existing = place.review || '';
    const appended = existing
      ? `${existing}\n---\n${reviewDraft.trim()}`
      : reviewDraft.trim();
    await onUpdatePlace({ ...place, review: appended });
    setSaving(false);
    setEditingReview(false);
    setReviewDraft('');
  };

  return (
    <aside
      className="place-detail-sidebar open"
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="entry-panel-inner">
        <div className="entry-panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <PlaceTypeIcon placeType={place.placeType} size={40} />
            <div>
              <p className="entry-kicker">{match.label}</p>
              <h3 className="entry-title">{place.name || 'Untitled place'}</h3>
            </div>
          </div>
          <button type="button" className="entry-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="entry-scroll-body">
          {activePhoto && (
            <div className="detail-gallery">
              <img
                src={activePhoto.url}
                alt={activePhoto.name}
                className="detail-gallery-main"
                draggable="false"
              />
              {place.photos.length > 1 && (
                <div className="map-popup-thumb-row" style={{ padding: '6px 0 0' }}>
                  {place.photos.map((photo, index) => (
                    <button
                      key={photo.id}
                      type="button"
                      className={`map-popup-thumb-button ${index === galleryIndex ? 'active' : ''}`}
                      onClick={() => setGalleryIndex(index)}
                    >
                      <img
                        src={photo.url}
                        alt={photo.name}
                        className="map-popup-thumb-image"
                        draggable="false"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="detail-meta-row">
            <div className="detail-meta-chip detail-meta-chip--rating">
              {place.rating ? `${place.rating} / 5` : 'No rating'}
            </div>
            {place.people?.length > 0 && (
              <div className="detail-people-row">
                {place.people.map((personName) => {
                  const member = flockMembers.find((g) => g.name === personName);
                  if (!member) return null;
                  return (
                    <div key={personName} className="map-popup-person-chip" title={personName}>
                      <div className="map-popup-person-avatar">
                        <img src={member.art} alt={member.name} draggable="false" className="map-popup-person-art" />
                      </div>
                      <span className="map-popup-person-name">{personName}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Review section — append new entries */}
          <div className="detail-review-block">
            <div className="detail-review-header">
              <p className="detail-review-label">Reviews</p>
              {!editingReview && (
                <button
                  type="button"
                  className="detail-review-edit-btn"
                  onClick={handleStartEdit}
                >
                  + Add review
                </button>
              )}
            </div>

            {/* Existing review entries displayed as a list */}
            {place.review ? (
              <div className="detail-review-entries">
                {place.review.split('\n---\n').map((entry, i) => (
                  <p key={i} className="detail-review-text detail-review-entry">
                    {entry}
                  </p>
                ))}
              </div>
            ) : (
              !editingReview && (
                <p className="detail-review-text" style={{ color: '#b09a90' }}>No reviews yet.</p>
              )
            )}

            {/* New review textarea — shown below existing entries */}
            {editingReview && (
              <>
                <textarea
                  className="detail-review-textarea"
                  rows={4}
                  value={reviewDraft}
                  onChange={(e) => setReviewDraft(e.target.value)}
                  placeholder="Write your review…"
                  autoFocus
                />
                <div className="detail-review-actions">
                  <button
                    type="button"
                    className="detail-review-cancel-btn"
                    onClick={() => { setEditingReview(false); setReviewDraft(''); }}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="detail-review-save-btn"
                    onClick={handleSaveReview}
                    disabled={saving || !reviewDraft.trim()}
                  >
                    {saving ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}


// ─── ZoomableMap ──────────────────────────────────────────────────────────────
function ZoomableMap({ onSavePlace, onUpdatePlace, focusedPlace, onFocusPlace, savedPlaces = [], typeFilter, onClearFilter, flockMembers = [], onSetHome, onFilterType }) {
  const mapContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const [map, setMap] = useState(null);
  const [mapError, setMapError] = useState('');
  const [locating, setLocating] = useState(false);
  const [homeMode, setHomeMode] = useState(false); // next tap on the globe sets your home
  const [savingHome, setSavingHome] = useState(false);

  const emptyFormState = {
    name: '',
    review: '',
    files: [],
    photos: [],
    people: [],
    rating: 0,
    placeType: null, // plain pin until a type is picked
  };

  const [pin, setPin] = useState(null); // { lat, lng } of a place being added
  const [formState, setFormState] = useState(emptyFormState);

  const panelOpen = Boolean(pin);
  const displayPlace = focusedPlace || null;
  const detailOpen = Boolean(displayPlace);

  const mappablePlaces = useMemo(
    () => savedPlaces.filter((p) => p.lat != null && p.lng != null),
    [savedPlaces]
  );

  const revokePhotoUrls = (photos = []) => {
    photos.forEach((photo) => {
      if (photo?.url?.startsWith('blob:')) URL.revokeObjectURL(photo.url);
    });
  };

  useEffect(() => {
    return () => { revokePhotoUrls(formState.photos); };
  }, []);

  const resetDraftForm = () => {
    setFormState(emptyFormState);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Start a new place at a spot on the globe
  const startPinAt = ({ lat, lng }, name = '') => {
    if (onFocusPlace) onFocusPlace(null);
    revokePhotoUrls(formState.photos);
    setPin({ lat, lng });
    setFormState({ ...emptyFormState, name });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Picked a search result: fly there and drop a plain pin with its name filled in
  const handlePickSearchResult = (result) => {
    if (!map) return;
    setHomeMode(false);
    map.flyTo({ center: [result.lng, result.lat], zoom: result.zoom, duration: 2000, essential: true });
    startPinAt({ lat: result.lat, lng: result.lng }, result.name);
  };

  const saveHomeAt = async (spot) => {
    if (!onSetHome) return;
    setSavingHome(true);
    const ok = await onSetHome(spot);
    setSavingHome(false);
    if (ok) setHomeMode(false);
  };

  // The map is created once, so its click handler reads the latest function from a ref
  const startPinRef = useRef(startPinAt);
  startPinRef.current = (spot) => (homeModeRef.current ? saveHomeAt(spot) : startPinAt(spot));
  const homeModeRef = useRef(homeMode);
  homeModeRef.current = homeMode;

  const me = flockMembers.find((g) => g.isMe);
  const needsHome = Boolean(me && !me.home);

  // Where each goose should stand right now:
  //  • at the pin being added, if ticked in "Who was there"
  //  • at the open place, if they went there
  //  • otherwise at home (hidden if they haven't set one)
  const gooseSpots = useMemo(() => {
    const gathering = pin
      ? { at: pin, names: formState.people }
      : displayPlace && displayPlace.lat != null
        ? { at: { lat: displayPlace.lat, lng: displayPlace.lng }, names: displayPlace.people || [] }
        : null;

    const spots = flockMembers.map((goose) => {
      const atPin = Boolean(gathering && gathering.names.includes(goose.name));
      return { goose, atPin, target: atPin ? gathering.at : goose.home, offset: [0, 0] };
    });

    // Spread geese that share a spot so they don't stand on top of each other
    const groups = {};
    spots.forEach((spot) => {
      if (!spot.target) return;
      const precision = spot.atPin ? 5 : 2; // homes within ~1 km huddle together
      const key = `${spot.atPin}|${spot.target.lat.toFixed(precision)}|${spot.target.lng.toFixed(precision)}`;
      (groups[key] ||= []).push(spot);
    });
    Object.values(groups).forEach((group) => {
      group.sort((a, b) => a.goose.name.localeCompare(b.goose.name));
      group.forEach((spot, i) => {
        if (spot.atPin) {
          // Alternate left / right of the pin, stepping outward
          const side = i % 2 === 0 ? -1 : 1;
          const step = Math.floor(i / 2);
          spot.offset = [side * (46 + step * 38), 4 + (step % 2) * 6];
        } else {
          spot.offset = [(i - (group.length - 1) / 2) * 26, 0];
        }
      });
    });
    return spots;
  }, [pin?.lat, pin?.lng, formState.people, displayPlace, flockMembers]);

  // ── Create the globe once
  useEffect(() => {
    let cancelled = false;
    let created = null;
    let resizeObserver = null;

    (async () => {
      let style;
      try {
        const res = await fetch(MAP_STYLE_URL);
        if (!res.ok) throw new Error(`style ${res.status}`);
        style = gaggleStyle(await res.json());
      } catch (err) {
        console.error('Map style failed to load:', err);
        setMapError('The map couldn’t load. Check your connection and reopen the Map tab.');
        style = gaggleStyle({ version: 8, sources: {}, layers: [{ id: 'background', type: 'background', paint: {} }] });
      }
      if (cancelled || !mapContainerRef.current) return;

      created = new maplibregl.Map({
        container: mapContainerRef.current,
        style,
        center: WORLD_VIEW.center,
        zoom: WORLD_VIEW.zoom,
        attributionControl: { compact: true },
        maxPitch: 60,
      });

      const countryLayers = (style.layers || [])
        .map((l) => l.id)
        .filter((id) => COUNTRY_LABEL_LAYER.test(id));
      let expandedCountry = null;
      const setExpandedCountry = (name) => {
        if (name === expandedCountry) return;
        expandedCountry = name;
        countryLayers.forEach((id) => {
          if (created.getLayer(id)) created.setLayoutProperty(id, 'text-field', countryLabelField(name));
        });
      };

      created.on('click', (e) => {
        // Clicks on a pin or popup are handled by those elements
        if (e.originalEvent?.target?.closest?.('.gaggle-marker, .maplibregl-popup')) return;

        // Tapping a country's short label shows its full name instead of adding a place
        if (countryLayers.length) {
          const { x, y } = e.point;
          const hit = created.queryRenderedFeatures([[x - 16, y - 10], [x + 16, y + 10]], { layers: countryLayers })[0];
          if (hit?.properties?.name) {
            setExpandedCountry(hit.properties.name === expandedCountry ? null : hit.properties.name);
            return;
          }
        }

        setExpandedCountry(null);
        startPinRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      });

      // Pointer cursor over country labels so they look tappable
      countryLayers.forEach((id) => {
        created.on('mouseenter', id, () => { created.getCanvas().style.cursor = 'pointer'; });
        created.on('mouseleave', id, () => { created.getCanvas().style.cursor = ''; });
      });

      resizeObserver = new ResizeObserver(() => created.resize());
      resizeObserver.observe(mapContainerRef.current);

      created.once('load', () => { if (!cancelled) setMap(created); });
    })();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      created?.remove();
    };
  }, []);

  // Fly from the whole globe down to where the flock has been
  const flyToFlock = (instant = false) => {
    if (!map) return;
    if (mappablePlaces.length === 0) {
      map.flyTo({ ...HOME_VIEW, duration: instant ? 0 : 2200, essential: true });
      return;
    }
    const bounds = new maplibregl.LngLatBounds();
    mappablePlaces.forEach((p) => bounds.extend([p.lng, p.lat]));
    map.fitBounds(bounds, { padding: 80, maxZoom: 16, duration: instant ? 0 : 2200, essential: true });
  };

  // First load: once the map and the places are both ready, fly in
  const flewInRef = useRef(false);
  useEffect(() => {
    if (!map || flewInRef.current) return;
    if (focusedPlace) return; // the focus effect below handles this case
    flewInRef.current = true;
    const timer = setTimeout(() => flyToFlock(), 400);
    return () => clearTimeout(timer);
  }, [map, mappablePlaces.length]);

  // Opening a place (from Places, search, or tapping its pin) centers on it
  useEffect(() => {
    if (!focusedPlace) return;
    setPin(null);
    if (!map || focusedPlace.lat == null) return;
    flewInRef.current = true;
    map.flyTo({
      center: [focusedPlace.lng, focusedPlace.lat],
      zoom: Math.max(map.getZoom(), 16),
      duration: 1600,
      essential: true,
    });
  }, [map, focusedPlace?.dbId, focusedPlace?.id]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        map?.flyTo({ center: [here.lng, here.lat], zoom: 16.5, duration: 1800, essential: true });
        startPinAt(here);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleFormChange = (field, value) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  const handleFilesChange = (e) => {
    const incomingFiles = Array.from(e.target.files || []);
    if (!incomingFiles.length) return;
    const nextPhotos = incomingFiles.map((file, index) => ({
      id: `${file.name}-${file.size}-${index}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name, file, url: URL.createObjectURL(file),
    }));
    setFormState((prev) => ({
      ...prev,
      files: [...prev.files, ...incomingFiles],
      photos: [...prev.photos, ...nextPhotos],
    }));
    e.target.value = '';
  };

  const togglePerson = (personName) => {
    setFormState((prev) => ({
      ...prev,
      people: prev.people.includes(personName)
        ? prev.people.filter((n) => n !== personName)
        : [...prev.people, personName],
    }));
  };

  const handleRatingSelect = (value) => {
    setFormState((prev) => ({ ...prev, rating: prev.rating === value ? 0 : value }));
  };

  const handlePlaceTypeSelect = (value) => {
    setFormState((prev) => ({ ...prev, placeType: value }));
  };

  const handleSavePin = () => {
    if (!pin) return;
    const savedPlace = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      lat: pin.lat,
      lng: pin.lng,
      name: formState.name,
      review: formState.review,
      people: formState.people,
      rating: formState.rating,
      photos: formState.photos,
      fileName: formState.photos.length > 0 ? formState.photos.map((p) => p.name).join(', ') : '',
      placeType: formState.placeType || null,
    };
    onSavePlace(savedPlace);
    setPin(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setFormState(emptyFormState);
  };

  const handleClosePin = () => {
    revokePhotoUrls(formState.photos);
    setPin(null);
    resetDraftForm();
  };

  const handleCloseFocusedPlace = () => {
    if (onFocusPlace) onFocusPlace(null);
  };

  return (
    <div className={`map-layout ${panelOpen || detailOpen ? 'panel-open' : ''}`}>
      {detailOpen && !panelOpen && (
        <PlaceDetailPanel
          place={displayPlace}
          onClose={handleCloseFocusedPlace}
          onUpdatePlace={onUpdatePlace}
          flockMembers={flockMembers}
        />
      )}

      <aside
        className={`map-entry-sidebar ${panelOpen ? 'open' : ''}`}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="entry-panel-inner">
          <div className="entry-panel-header">
            <div>
              <p className="entry-kicker">New place</p>
              <h3 className="entry-title">{formState.name || pin?.name || 'Add location details'}</h3>
            </div>
            <button type="button" className="entry-close" onClick={handleClosePin} aria-label="Close">
              ×
            </button>
          </div>

          <div className="entry-scroll-body">
            <label className="entry-field">
              <span>Name of place</span>
              <input
                type="text"
                value={formState.name}
                onChange={(e) => handleFormChange('name', e.target.value)}
                placeholder="Add place name"
              />
            </label>

            <div className="entry-field">
              <span>Type of Place</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '10px' }}>
                {placeTypeOptions.map((item) => {
                  const selected = formState.placeType === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => handlePlaceTypeSelect(item.value)}
                      aria-pressed={selected}
                      title={item.label}
                      style={{
                        borderRadius: '16px',
                        border: selected ? '2px solid rgba(126, 92, 255, 0.55)' : '1px solid rgba(255,255,255,0.18)',
                        background: selected ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0.08)',
                        padding: '12px 8px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        minHeight: '96px',
                      }}
                    >
                      <img
                        src={item.art}
                        alt={item.label}
                        draggable="false"
                        style={{ width: '48px', height: '48px', objectFit: 'contain', display: 'block' }}
                      />
                      <span style={{ fontSize: '12px' }}>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="entry-field">
              <span>Who was there</span>
              <div className="entry-gaggle-picker" aria-label="Select gaggle members">
                {flockMembers.map((goose) => {
                  const selected = formState.people.includes(goose.name);
                  return (
                    <button
                      key={goose.name}
                      type="button"
                      className={`gaggle-select-chip ${selected ? 'selected' : ''}`}
                      onClick={() => togglePerson(goose.name)}
                      aria-pressed={selected}
                      title={goose.name}
                    >
                      <span className="gaggle-select-icon-box">
                        <GooseIcon goose={goose} className="gaggle-select-art" />
                      </span>
                      <span className="gaggle-select-check" aria-hidden="true">✓</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="entry-field">
              <span>Rating</span>
              <div className="rating-picker" aria-label="Place rating">
                {ratingIcons.map((item) => {
                  const active = item.value <= formState.rating;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      className={`rating-chip ${active ? 'active' : ''}`}
                      onClick={() => handleRatingSelect(item.value)}
                      aria-pressed={active}
                      title={item.label}
                    >
                      <span className="rating-icon-box">
                        <RatingIcon item={item} className="rating-art" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="entry-field">
              <span>Upload pictures</span>
              <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFilesChange} />
              {formState.photos.length > 0 && (
                <div className="entry-photo-strip">
                  {formState.photos.map((photo) => (
                    <img key={photo.id} src={photo.url} alt={photo.name} className="entry-photo-thumb" draggable="false" />
                  ))}
                </div>
              )}
            </label>

            <label className="entry-field">
              <span>Review</span>
              <textarea
                rows={4}
                value={formState.review}
                onChange={(e) => handleFormChange('review', e.target.value)}
                placeholder="Write your review"
              />
            </label>
          </div>

          <button type="button" className="entry-save" onClick={handleSavePin}>
            Save place
          </button>
        </div>
      </aside>

      <div className={`map-stage ${panelOpen ? 'shifted' : ''}`}>
        <div className="zoomable-map globe-map">
          <div ref={mapContainerRef} className="globe-canvas" />

          {/* Saved places */}
          {map && mappablePlaces.map((place) => {
            const isSelected = (displayPlace?.dbId || displayPlace?.id) === (place.dbId || place.id);
            return (
              <MapMarker key={place.dbId || place.id} map={map} lat={place.lat} lng={place.lng} raised={isSelected}>
                <button
                  type="button"
                  className={`globe-place-button ${isSelected ? 'selected' : ''}`}
                  onClick={(e) => { e.stopPropagation(); if (onFocusPlace) onFocusPlace(place); }}
                  aria-label={`Open ${place.name || 'saved place'}`}
                  title={place.name || 'Saved place'}
                >
                  <PlaceTypeIcon placeType={place.placeType} className="globe-place-icon" />
                </button>
              </MapMarker>
            );
          })}

          {/* The flock: each goose stands at home, or with the group at a pin */}
          {map && gooseSpots.map(({ goose, target, offset }) => (
            <WalkingGoose
              key={goose.dbId || goose.name}
              map={map}
              goose={goose}
              target={target}
              offset={offset}
            />
          ))}

          {/* Place being added */}
          {map && pin && (
            <MapMarker map={map} lat={pin.lat} lng={pin.lng} raised>
              <div className="globe-place-button draft">
                <PlaceTypeIcon placeType={formState.placeType} className="globe-place-icon" />
              </div>
            </MapMarker>
          )}

          {/* Small popup bubble above the selected place */}
          {map && displayPlace && displayPlace.lat != null && (
            <MapPopup map={map} lat={displayPlace.lat} lng={displayPlace.lng}>
              <div className="map-place-popup globe-popup">
                <div className="map-place-popup-head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <PlaceTypeIcon placeType={displayPlace.placeType} size={28} />
                    <div>
                      <p className="map-place-popup-kicker">
                        {getPlaceType(displayPlace.placeType).label}
                      </p>
                      <h4>{displayPlace.name || 'Untitled place'}</h4>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="map-place-popup-close"
                    onClick={handleCloseFocusedPlace}
                    aria-label="Close popup"
                  >
                    ×
                  </button>
                </div>

                <div className="map-place-popup-meta">
                  <span>{displayPlace.rating ? `${displayPlace.rating}/5` : 'No rating'}</span>
                </div>

                {displayPlace.people?.length > 0 && (
                  <div className="map-popup-people-row">
                    {displayPlace.people.map((personUiName) => {
                      const goose = flockMembers.find((g) => g.name === personUiName);
                      if (!goose) return null;
                      return (
                        <div key={personUiName} className="map-popup-person-chip" title={personUiName}>
                          <div className="map-popup-person-avatar">
                            <GooseIcon goose={goose} className="map-popup-person-art" />
                          </div>
                          <span className="map-popup-person-name">{personUiName}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </MapPopup>
          )}

          {typeFilter && (
            <div className="map-filter-badge">
              <PlaceTypeIcon placeType={typeFilter} size={20} />
              <span>{placeTypeOptions.find((o) => o.value === typeFilter)?.label}</span>
              <button
                type="button"
                className="map-filter-clear"
                onClick={(e) => { e.stopPropagation(); onClearFilter(); }}
                aria-label="Clear filter"
              >
                ×
              </button>
            </div>
          )}

          {!map && !mapError && <div className="globe-status">Loading the globe…</div>}
          {mapError && <div className="globe-status error">{mapError}</div>}

          {map && homeMode && (
            <div className="globe-banner">
              <span>{savingHome ? 'Saving your home…' : 'Tap the globe where your goose lives'}</span>
              {'geolocation' in navigator && (
                <button
                  type="button"
                  disabled={savingHome}
                  onClick={() => navigator.geolocation.getCurrentPosition(
                    (pos) => saveHomeAt({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                    () => {},
                    { enableHighAccuracy: false, timeout: 10000 }
                  )}
                >
                  Use my location
                </button>
              )}
              <button type="button" className="ghost" onClick={() => setHomeMode(false)}>Cancel</button>
            </div>
          )}

          {map && !homeMode && needsHome && !pin && !displayPlace && (
            <div className="globe-banner">
              <span>🪿 Your goose needs a home</span>
              <button type="button" onClick={() => setHomeMode(true)}>Set home</button>
            </div>
          )}

          {!pin && !displayPlace && !homeMode && !needsHome && map && (
            <div className="globe-hint">Tap anywhere on the globe to add a place</div>
          )}

          {/* Search sits inside the map so it stays centered on it */}
          <PlaceSearch
            map={map}
            savedPlaces={savedPlaces}
            onPickPlace={handlePickSearchResult}
            onOpenSaved={(place) => onFocusPlace && onFocusPlace(place)}
            onFilterType={onFilterType}
          />

          <div className="zoom-controls">
            <button type="button" className="zoom-button" onClick={() => map?.zoomIn()} title="Zoom in">+</button>
            <button type="button" className="zoom-button" onClick={() => map?.zoomOut()} title="Zoom out">−</button>
            <button type="button" className="zoom-button" onClick={() => flyToFlock()} title="Our places">🪿</button>
            {onSetHome && (
              <button
                type="button"
                className={`zoom-button ${homeMode ? 'active' : ''}`}
                onClick={() => { setPin(null); if (onFocusPlace) onFocusPlace(null); setHomeMode((v) => !v); }}
                title="Set my home"
              >
                🏠
              </button>
            )}
            <button
              type="button"
              className="zoom-button"
              onClick={() => map?.flyTo({ ...WORLD_VIEW, duration: 1800, essential: true })}
              title="Whole world"
            >
              🌍
            </button>
            {'geolocation' in navigator && (
              <button
                type="button"
                className="zoom-button"
                onClick={handleLocateMe}
                disabled={locating || !map}
                title="Add a place where I am"
              >
                {locating ? '…' : '📍'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
