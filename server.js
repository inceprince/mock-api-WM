const path = require('path');
const jsonServer = require('json-server');
const customMiddleware = require('./middleware');

const server = jsonServer.create();
const router = jsonServer.router(path.join(__dirname, 'db.json'));
const defaults = jsonServer.defaults({ noCors: true });

const API_PREFIX = '/api/v1';
const BOOKING_API_PREFIX = '/api';
const REFRESH_COOKIE_NAME = 'wm_refresh_token';
const ACCESS_TOKEN_TTL_MS = 1000 * 60 * 15;
const ACCESS_TOKEN_EXPIRES_IN_SECONDS = 900;
const RESET_TOKEN_TTL_MS = 1000 * 60 * 30;
const DEFAULT_AVATAR_URL = '/uploads/avatars/mock-avatar.jpg';
const DEFAULT_WORKSHOP_IMAGE_URL = 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&auto=format&fit=crop';

server.use(defaults);
server.use(jsonServer.bodyParser);
server.use(customMiddleware);

function nowIso() {
  return new Date().toISOString();
}

function getDb() {
  return router.db;
}

function ensureCollection(name, fallbackValue) {
  const db = getDb();
  if (db.get(name).value() === undefined) {
    db.set(name, fallbackValue).write();
  }
}

function seedWorkshopsIfMissing() {
  const db = getDb();
  const workshops = db.get('workshops').value() || [];
  if (workshops.length > 0) {
    return;
  }

  const topics = db.get('topics').value() || [];
  const smeProfiles = db.get('smeProfiles').value() || [];
  const workshopRequests = db.get('workshopRequests').value() || [];
  const topicById = topics.reduce((acc, topic) => {
    acc[Number(topic.id)] = topic;
    return acc;
  }, {});
  const profileByUserId = smeProfiles.reduce((acc, profile) => {
    acc[Number(profile.userId)] = profile;
    return acc;
  }, {});

  const seededWorkshops = workshopRequests
    .filter((item) => item.smeId && item.topicId)
    .slice(0, 8)
    .map((item, index) => {
      const topic = topicById[Number(item.topicId)];
      const profile = profileByUserId[Number(item.smeId)];
      const startDate = item.preferredDate || nowIso();
      const endDate = new Date(new Date(startDate).getTime() + Number(item.durationHours || 2) * 60 * 60 * 1000).toISOString();

      return {
        id: `wrk-${index + 1}`,
        smeProfileId: profile ? String(profile.id) : null,
        userId: String(item.smeId),
        name: topic?.name || `Workshop ${index + 1}`,
        description: item.description || '',
        minPrice: Number(item.budget || 0),
        maxPrice: Number(item.budget || 0),
        negotiable: true,
        mode: String(item.location || '').toLowerCase() === 'online' ? 'ONLINE' : 'OFFLINE',
        type: 'TECHNICAL',
        location: item.location || 'Online',
        durationHours: Number(item.durationHours || 2),
        startDate,
        endDate,
        level: Number(item.durationHours || 0) >= 7 ? 'ADVANCED' : Number(item.durationHours || 0) >= 4 ? 'INTERMEDIATE' : 'BEGINNER',
        categorySlug: slugifyTopic(topic?.name || 'general'),
        imageUrl: item.imageUrl || DEFAULT_WORKSHOP_IMAGE_URL,
        status: index < 4 ? 'PUBLISHED' : index < 6 ? 'PENDING_APPROVAL' : 'DRAFT',
        createdAt: nowIso(),
        updatedAt: nowIso()
      };
    });

  db.set('workshops', seededWorkshops).write();
}

function seedWorkshopRequestsBoardIfMissing() {
  const db = getDb();
  const boardRequests = db.get('workshopRequestsBoard').value() || [];
  if (boardRequests.length > 0) {
    return;
  }

  const workshopRequests = db.get('workshopRequests').value() || [];
  const seededRequests = workshopRequests.slice(0, 10).map((item, index) => ({
    id: `wreq-${index + 1}`,
    requesterUserId: String(item.requesterId),
    topic: item.topic || item.title || 'Workshop Request',
    description: item.description || '',
    budget: Number(item.budget || 0),
    preferredDate: item.preferredDate ? String(item.preferredDate).slice(0, 10) : nowIso().slice(0, 10),
    status: index < 4 ? 'VISIBLE_TO_SMES' : index < 7 ? 'PENDING' : 'APPROVED',
    adminNote: null,
    reviewedBy: null,
    reviewedAt: null,
    createdAt: nowIso(),
    updatedAt: nowIso()
  }));

  db.set('workshopRequestsBoard', seededRequests).write();
}

function seedSupportTicketsIfMissing() {
  const db = getDb();
  const tickets = db.get('supportTickets').value() || [];
  if (tickets.length > 0) {
    return;
  }

  const seededTickets = [
    {
      id: 'sup-1',
      type: 'TECHNICAL',
      subject: 'Unable to join live workshop session',
      message: 'The join button keeps loading and the room never opens on Chrome.',
      priority: 'HIGH',
      status: 'OPEN',
      reporterName: 'Riya Sharma',
      reporterEmail: 'riya.sharma@example.com',
      reporterRole: 'individual',
      adminNote: null,
      resolvedAt: null,
      resolvedById: null,
      createdAt: nowIso(),
      updatedAt: nowIso()
    },
    {
      id: 'sup-2',
      type: 'PAYMENT',
      subject: 'Payment deducted but booking not confirmed',
      message: 'Amount was debited, but my booking page still shows pending.',
      priority: 'URGENT',
      status: 'OPEN',
      reporterName: 'Aarav Mehta',
      reporterEmail: 'aarav.mehta@example.com',
      reporterRole: 'institution',
      adminNote: null,
      resolvedAt: null,
      resolvedById: null,
      createdAt: nowIso(),
      updatedAt: nowIso()
    },
    {
      id: 'sup-3',
      type: 'ACCOUNT',
      subject: 'SME profile documents not reflecting after upload',
      message: 'Uploaded certifications appear successful but disappear after refresh.',
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      reporterName: 'Neha Kapoor',
      reporterEmail: 'neha.kapoor@example.com',
      reporterRole: 'sme',
      adminNote: 'Engineering reproduction requested.',
      resolvedAt: null,
      resolvedById: '999',
      createdAt: nowIso(),
      updatedAt: nowIso()
    }
  ];

  db.set('supportTickets', seededTickets).write();
}

function ensureDefaults() {
  ensureCollection('mockSessions', []);
  ensureCollection('passwordResets', []);
  ensureCollection('smeApplications', []);
  ensureCollection('smeDocuments', []);
  ensureCollection('workshops', []);
  ensureCollection('bookings', []);
  ensureCollection('notifications', []);
  ensureCollection('workshopRequestsBoard', []);
  ensureCollection('supportTickets', []);

  const db = getDb();
  const users = db.get('users').value() || [];
  const auth = db.get('auth').value() || {};
  const loginMap = auth.login || {};

  const adminEmail = 'admin@workshopmantra.com';
  const hasAdmin = users.some((user) => user.role === 'admin') || loginMap[adminEmail];

  if (!hasAdmin) {
    const adminUser = {
      id: 999,
      name: 'Admin User',
      email: adminEmail,
      phone: '+91-9000000000',
      role: 'admin',
      status: 'active',
      created_at: nowIso()
    };

    db.get('users').push(adminUser).write();
    setLoginEntry(adminEmail, {
      email: adminEmail,
      password: 'password123',
      response: {
        user: {
          id: 999,
          name: 'Admin User',
          email: adminEmail,
          phone: '+91-9000000000',
          role: 'admin',
          roles: ['admin'],
          status: 'active',
          createdAt: nowIso(),
          profile: {
            verificationStatus: 'verified'
          }
        },
        token: 'mock_admin_token',
        refreshToken: 'mock_admin_refresh',
        expiresIn: 3600
      }
    });
  }

  seedWorkshopsIfMissing();
  seedWorkshopRequestsBoardIfMissing();
  seedSupportTicketsIfMissing();
}

ensureDefaults();

function apiSuccess(res, data, message, status = 200) {
  return res.status(status).json({
    success: true,
    data,
    message,
    timestamp: nowIso()
  });
}

function apiError(res, status, message, error, reqPath, data = null) {
  return res.status(status).json({
    success: false,
    data,
    message,
    error,
    timestamp: nowIso(),
    path: reqPath
  });
}

function parseCookies(req) {
  const cookieHeader = req.headers.cookie || '';
  return cookieHeader.split(';').reduce((acc, part) => {
    const [rawKey, ...rest] = part.trim().split('=');
    if (!rawKey) {
      return acc;
    }
    acc[rawKey] = decodeURIComponent(rest.join('='));
    return acc;
  }, {});
}

function getBearerToken(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7);
}

function normalizeRole(role) {
  if (!role) {
    return null;
  }

  const cleanRole = String(role).replace(/^ROLE_/, '').toLowerCase();
  const roleMap = {
    individual: 'ROLE_INDIVIDUAL',
    institution: 'ROLE_INSTITUTION',
    sme: 'ROLE_SME',
    admin: 'ROLE_ADMIN'
  };

  return roleMap[cleanRole] || null;
}

function apiRoleToInternal(role) {
  const cleanRole = String(role || '').replace(/^ROLE_/, '').toLowerCase();
  return cleanRole || null;
}

function signupRoleToInternal(role) {
  const cleanRole = String(role || '').toUpperCase();
  if (cleanRole === 'INDIVIDUAL') {
    return 'individual';
  }
  if (cleanRole === 'INSTITUTION') {
    return 'institution';
  }
  return null;
}

function getAuthLoginMap() {
  return getDb().get('auth.login').value() || {};
}

function findLoginEntryByEmail(email) {
  return getAuthLoginMap()[String(email || '').toLowerCase()] || null;
}

function replaceLoginMap(loginMap) {
  getDb().set('auth.login', loginMap).write();
}

function setLoginEntry(email, entry) {
  replaceLoginMap({
    ...getAuthLoginMap(),
    [String(email || '').toLowerCase()]: entry
  });
}

function updateLoginEntry(email, updater) {
  const normalizedEmail = String(email || '').toLowerCase();
  const currentEntry = findLoginEntryByEmail(normalizedEmail);
  if (!currentEntry) {
    return;
  }

  replaceLoginMap({
    ...getAuthLoginMap(),
    [normalizedEmail]: updater(currentEntry)
  });
}

function findUserById(userId) {
  return getDb().get('users').find({ id: Number(userId) }).value() || null;
}

function findUserByEmail(email) {
  return getDb().get('users').find({ email }).value() || null;
}

function getUserSeedProfile(user) {
  if (!user?.email) {
    return {};
  }

  const loginEntry = findLoginEntryByEmail(user.email);
  return loginEntry?.response?.user?.profile || {};
}

function getSmeProfileByUserId(userId) {
  return getDb().get('smeProfiles').find({ userId: Number(userId) }).value() || null;
}

function getSmeProfileById(profileId) {
  return getDb().get('smeProfiles').find({ id: Number(profileId) }).value() || null;
}

function getSmeDocumentsByProfileId(profileId) {
  return getDb().get('smeDocuments').filter({ smeProfileId: String(profileId) }).value() || [];
}

function normalizeSmeVerificationStatus(status) {
  const cleanStatus = String(status || '').toUpperCase();
  if (cleanStatus === 'VERIFIED') {
    return 'VERIFIED';
  }
  if (cleanStatus === 'REJECTED') {
    return 'REJECTED';
  }
  return 'PENDING';
}

function hasVerifiedBadge(profile) {
  return normalizeSmeVerificationStatus(profile?.verificationStatus) === 'VERIFIED';
}

function normalizeWorkshopStatus(status) {
  const cleanStatus = String(status || '').toUpperCase();
  if (cleanStatus === 'APPROVED' || cleanStatus === 'REJECTED' || cleanStatus === 'PENDING') {
    return cleanStatus;
  }
  if (cleanStatus === 'PUBLISHED') {
    return 'APPROVED';
  }
  if (cleanStatus === 'PENDING_APPROVAL' || cleanStatus === 'DRAFT') {
    return 'PENDING';
  }
  return 'PENDING';
}

function syncUserRole(user, internalRole) {
  getDb().get('users').find({ id: Number(user.id) }).assign({ role: internalRole }).write();
  updateLoginEntry(user.email, (entry) => ({
    ...entry,
    response: {
      ...entry.response,
      user: {
        ...entry.response?.user,
        role: internalRole,
        roles: [internalRole]
      }
    }
  }));
}

function replaceSmeTopics(profileId, topicSlugs = []) {
  const topics = getDb().get('topics').value() || [];
  getDb().set(
    'smeTopics',
    (getDb().get('smeTopics').value() || []).filter((item) => Number(item.smeId) !== Number(profileId))
  ).write();

  topicSlugs.forEach((slug) => {
    const matchedTopic = topics.find((topic) => slugifyTopic(topic.name) === String(slug || '').toLowerCase());
    if (matchedTopic) {
      getDb().get('smeTopics').push({
        id: getNextId('smeTopics'),
        smeId: Number(profileId),
        topicId: Number(matchedTopic.id)
      }).write();
    }
  });
}

function buildSmeProfileResponse(profile, options = {}) {
  const user = options.user || findUserById(profile.userId);
  const seedProfile = user ? getUserSeedProfile(user) : {};
  const verificationStatus = normalizeSmeVerificationStatus(profile.verificationStatus);
  const reviewer = profile.reviewedById ? findUserById(profile.reviewedById) : null;

  return {
    id: String(profile.id),
    userId: String(profile.userId),
    fullName: user?.name || 'Unknown SME',
    email: user?.email || null,
    phone: user?.phone || null,
    businessName: profile.businessName || user?.name || null,
    businessType: profile.businessType || null,
    location: profile.location || null,
    headline: profile.headline || null,
    expertiseSummary: profile.expertiseSummary || null,
    bio: profile.bio || null,
    experienceYears: Number(profile.experienceYears || 0),
    avatarUrl: profile.profileImage || seedProfile.profileImage || seedProfile.avatar || DEFAULT_AVATAR_URL,
    linkedinUrl: profile.linkedinUrl || seedProfile.linkedinUrl || null,
    portfolioUrl: profile.portfolioUrl || profile.resumeUrl || seedProfile.resumeUrl || null,
    sampleVideoUrl: profile.sampleVideoUrl || seedProfile.sampleVideoUrl || null,
    certifications: Array.isArray(seedProfile.certifications)
      ? seedProfile.certifications
      : [],
    verificationStatus,
    verifiedBadge: verificationStatus === 'VERIFIED',
    adminNote: profile.adminNote || null,
    reviewedById: profile.reviewedById ? String(profile.reviewedById) : null,
    reviewedByName: reviewer?.name || null,
    reviewedAt: profile.reviewedAt || null,
    topics: getTopicNamesBySmeProfileId(profile.id).map((name) => slugifyTopic(name)),
    documents: getSmeDocumentsByProfileId(profile.id),
    createdAt: profile.createdAt || nowIso(),
    updatedAt: profile.updatedAt || profile.createdAt || nowIso()
  };
}

function getTopicNamesBySmeProfileId(smeProfileId) {
  const db = getDb();
  const topicIds = (db.get('smeTopics').filter({ smeId: Number(smeProfileId) }).value() || []).map((item) => item.topicId);
  return topicIds
    .map((topicId) => db.get('topics').find({ id: Number(topicId) }).value())
    .filter(Boolean)
    .map((topic) => topic.name);
}

function buildAuthUser(user, provider = 'LOCAL') {
  const seedProfile = getUserSeedProfile(user);
  const avatarUrl = seedProfile.avatar || seedProfile.profileImage || null;

  return {
    id: String(user.id),
    email: user.email,
    fullName: user.name,
    role: normalizeRole(user.role),
    avatarUrl,
    provider: [provider]
  };
}

function buildAuthPayload(user, token, provider = 'LOCAL', needsRoleSelection = false) {
  return {
    accessToken: token.accessToken,
    tokenType: 'Bearer',
    expiresIn: ACCESS_TOKEN_EXPIRES_IN_SECONDS,
    user: buildAuthUser(user, provider),
    needsRoleSelection
  };
}

function getNextId(collectionName) {
  const items = getDb().get(collectionName).value() || [];
  const maxId = items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
  return maxId + 1;
}

function createToken(prefix, userId) {
  return `${prefix}_${userId}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function createSession(user, provider = 'LOCAL') {
  const accessToken = createToken('mock_access', user.id);
  const refreshToken = createToken('mock_refresh', user.id);
  const session = {
    id: getNextId('mockSessions'),
    userId: Number(user.id),
    accessToken,
    refreshToken,
    provider,
    createdAt: nowIso(),
    expiresAt: new Date(Date.now() + ACCESS_TOKEN_TTL_MS).toISOString()
  };

  getDb().get('mockSessions').push(session).write();
  return session;
}

function clearUserSessions(userId) {
  getDb().set(
    'mockSessions',
    (getDb().get('mockSessions').value() || []).filter((session) => Number(session.userId) !== Number(userId))
  ).write();
}

function setRefreshCookie(res, refreshToken) {
  res.setHeader(
    'Set-Cookie',
    `${REFRESH_COOKIE_NAME}=${encodeURIComponent(refreshToken)}; Path=/; HttpOnly; SameSite=Lax`
  );
}

function clearRefreshCookie(res) {
  res.setHeader('Set-Cookie', `${REFRESH_COOKIE_NAME}=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax`);
}

function authenticateRequest(req) {
  const token = getBearerToken(req);
  if (!token) {
    return null;
  }

  const session = getDb().get('mockSessions').find({ accessToken: token }).value();
  if (!session) {
    return null;
  }

  const user = findUserById(session.userId);
  if (!user) {
    return null;
  }

  return { session, user };
}

function requireAuth(req, res, roles = []) {
  const auth = authenticateRequest(req);
  if (!auth) {
    apiError(res, 401, 'Unauthorized', 'UNAUTHORIZED', req.path);
    return null;
  }

  if (roles.length > 0 && !roles.includes(normalizeRole(auth.user.role))) {
    apiError(res, 403, 'Insufficient permissions', 'FORBIDDEN', req.path);
    return null;
  }

  return auth;
}

function buildProfileResponse(user) {
  const seedProfile = getUserSeedProfile(user);
  const normalizedRole = normalizeRole(user.role);
  const base = {
    id: String(user.id),
    userId: String(user.id),
    profileType: normalizedRole === 'ROLE_INSTITUTION' ? 'INSTITUTION' : 'INDIVIDUAL',
    fullName: user.name,
    email: user.email,
    phone: user.phone || null,
    bio: seedProfile.bio || null,
    avatarUrl: seedProfile.avatar || seedProfile.profileImage || null,
    createdAt: user.createdAt || user.created_at || nowIso(),
    updatedAt: seedProfile.updatedAt || user.updatedAt || user.createdAt || user.created_at || nowIso()
  };

  if (normalizedRole === 'ROLE_INSTITUTION') {
    const billing = seedProfile.billingAddress || {};
    return {
      ...base,
      institutionName: seedProfile.companyName || user.name,
      registrationNumber: seedProfile.registrationNumber || `REG-${user.id}`,
      websiteUrl: seedProfile.websiteUrl || null,
      addressLine1: billing.street || null,
      addressLine2: billing.line2 || null,
      city: billing.city || null,
      state: billing.state || null,
      country: billing.country || null,
      postalCode: billing.postalCode || null,
      location: seedProfile.location || billing.city || null,
      organisationType: seedProfile.organisationType || null,
      contactPerson: seedProfile.contactPerson || user.name || null
    };
  }

  return {
    ...base,
    dateOfBirth: seedProfile.dateOfBirth || null,
    gender: seedProfile.gender || null,
    profession: seedProfile.profession || null,
    location: seedProfile.location || null,
    learningInterest: seedProfile.learningInterest || null
  };
}

function buildSupportTicketResponse(ticket) {
  const resolver = ticket.resolvedById ? findUserById(ticket.resolvedById) : null;

  return {
    id: String(ticket.id),
    type: ticket.type || 'GENERAL',
    subject: ticket.subject || 'Support issue',
    message: ticket.message || '',
    priority: ticket.priority || 'MEDIUM',
    status: ticket.status || 'OPEN',
    reporterName: ticket.reporterName || 'Unknown reporter',
    reporterEmail: ticket.reporterEmail || null,
    reporterRole: ticket.reporterRole || null,
    adminNote: ticket.adminNote || null,
    resolvedAt: ticket.resolvedAt || null,
    resolvedById: ticket.resolvedById ? String(ticket.resolvedById) : null,
    resolvedByName: resolver?.name || null,
    createdAt: ticket.createdAt || nowIso(),
    updatedAt: ticket.updatedAt || ticket.createdAt || nowIso()
  };
}

const notificationStreams = new Map();

function registerNotificationStream(userId, res) {
  const key = String(userId);
  const streams = notificationStreams.get(key) || [];
  notificationStreams.set(key, [...streams, res]);
}

function unregisterNotificationStream(userId, res) {
  const key = String(userId);
  const streams = notificationStreams.get(key) || [];
  const nextStreams = streams.filter((stream) => stream !== res);
  if (nextStreams.length > 0) {
    notificationStreams.set(key, nextStreams);
    return;
  }
  notificationStreams.delete(key);
}

function sendSseEvent(res, eventName, data, id = null) {
  if (id) {
    res.write(`id: ${id}\n`);
  }
  res.write(`event: ${eventName}\n`);
  res.write(`data: ${typeof data === 'string' ? data : JSON.stringify(data)}\n\n`);
}

function normalizeNotificationRecord(notification) {
  return {
    id: String(notification.id),
    eventType: notification.eventType || 'SYSTEM',
    title: notification.title || 'Notification',
    body: notification.body || notification.message || '',
    targetUrl: notification.targetUrl || '/notifications',
    read: Boolean(notification.read ?? notification.isRead),
    readAt: notification.readAt || null,
    createdAt: notification.createdAt || nowIso()
  };
}

function createNotification(userId, notification) {
  const record = {
    id: String(notification.id || `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
    userId: Number(userId),
    eventType: notification.eventType || 'SYSTEM',
    title: notification.title || 'Notification',
    body: notification.body || notification.message || '',
    message: notification.body || notification.message || '',
    targetUrl: notification.targetUrl || '/notifications',
    read: false,
    isRead: false,
    readAt: null,
    createdAt: nowIso()
  };

  getDb().get('notifications').push(record).write();

  const liveRecord = normalizeNotificationRecord(record);
  (notificationStreams.get(String(userId)) || []).forEach((stream) => {
    sendSseEvent(stream, 'notification', liveRecord, liveRecord.id);
  });

  return liveRecord;
}

function syncLoginProfile(email, updater) {
  updateLoginEntry(email, (entry) => ({
    ...entry,
    response: {
      ...entry.response,
      user: {
        ...entry.response?.user,
        profile: updater(entry.response?.user?.profile || {})
      }
    }
  }));
}

function slugifyTopic(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) || parsed < 0 ? fallback : parsed;
}

function paginate(items, query = {}) {
  const pageNumber = parsePositiveInt(query.page, 0);
  const pageSize = Math.max(1, parsePositiveInt(query.size, 10));
  const start = pageNumber * pageSize;
  const content = items.slice(start, start + pageSize);
  const totalElements = items.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / pageSize));

  return {
    content,
    pageNumber,
    pageSize,
    totalElements,
    totalPages,
    first: pageNumber === 0,
    last: pageNumber >= totalPages - 1
  };
}

function sortItems(items, sortBy = 'createdAt', sortDir = 'desc') {
  const direction = String(sortDir || 'desc').toLowerCase() === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    const aValue = a?.[sortBy];
    const bValue = b?.[sortBy];
    if (aValue === bValue) {
      return 0;
    }
    return aValue > bValue ? direction : -direction;
  });
}

function getTopics() {
  return getDb().get('topics').value() || [];
}

function findTopicBySlug(slug) {
  return getTopics().find((topic) => slugifyTopic(topic.name) === String(slug || '').toLowerCase()) || null;
}

function getWorkshopCollection() {
  return getDb().get('workshops').value() || [];
}

function findWorkshopById(workshopId) {
  return getDb().get('workshops').find({ id: String(workshopId) }).value() || null;
}

function getWorkshopRequestCollection() {
  return getDb().get('workshopRequestsBoard').value() || [];
}

function findWorkshopRequestById(requestId) {
  return getDb().get('workshopRequestsBoard').find({ id: String(requestId) }).value() || null;
}

function getBookingCollection() {
  return getDb().get('bookings').value() || [];
}

function findBookingById(bookingId) {
  return getDb().get('bookings').find({ id: String(bookingId) }).value()
    || getDb().get('bookings').find({ id: Number(bookingId) }).value()
    || null;
}

function normalizeBookingStatus(status) {
  const cleanStatus = String(status || '').toLowerCase();
  if (cleanStatus === 'pending') {
    return 'requested';
  }
  if (['requested', 'confirmed', 'completed', 'cancelled', 'rejected'].includes(cleanStatus)) {
    return cleanStatus;
  }
  return 'requested';
}

function resolveBookingWorkshop(booking) {
  return findWorkshopById(booking.workshopId)
    || findWorkshopById(booking.requestId)
    || null;
}

function resolveBookingSmeProfile(booking, workshop = resolveBookingWorkshop(booking)) {
  if (booking.smeUserId) {
    return getSmeProfileByUserId(booking.smeUserId);
  }

  if (booking.smeId) {
    return getSmeProfileById(booking.smeId) || getSmeProfileByUserId(booking.smeId);
  }

  if (workshop?.smeProfileId) {
    return getSmeProfileById(workshop.smeProfileId);
  }

  if (workshop?.userId) {
    return getSmeProfileByUserId(workshop.userId);
  }

  return null;
}

function getBookingSmeUserId(booking, workshop = resolveBookingWorkshop(booking)) {
  if (booking.smeUserId) {
    return String(booking.smeUserId);
  }

  const profile = resolveBookingSmeProfile(booking, workshop);
  if (profile?.userId) {
    return String(profile.userId);
  }

  if (workshop?.userId) {
    return String(workshop.userId);
  }

  return null;
}

function hasBookingAccess(booking, user) {
  const role = normalizeRole(user.role);
  if (role === 'ROLE_ADMIN') {
    return true;
  }

  if (role === 'ROLE_SME') {
    const smeUserId = getBookingSmeUserId(booking);
    return String(smeUserId) === String(user.id);
  }

  if (role === 'ROLE_INSTITUTION') {
    return String(booking.institutionId || '') === String(user.id);
  }

  return String(booking.userId || '') === String(user.id);
}

function buildBookingResponse(booking) {
  const status = normalizeBookingStatus(booking.status);
  const workshop = resolveBookingWorkshop(booking);
  const smeProfile = resolveBookingSmeProfile(booking, workshop);
  const smeUser = smeProfile?.userId ? findUserById(smeProfile.userId) : null;
  const requestedDate = booking.requestedDate || normalizeDateValue(booking.bookingDate) || nowIso().slice(0, 10);
  const requestedTime = booking.requestedTime || normalizeTimeValue(booking.bookingDate) || '11:00';
  const timezone = booking.timezone || booking.sessionDetails?.online?.timezone || 'Asia/Kolkata';
  const bookingType = booking.bookingType || (booking.institutionId ? 'institution' : 'individual');
  const joiningLink =
    ['confirmed', 'completed'].includes(status)
      ? booking.joiningLink || `https://meet.workshopmantra.com/session/${booking.id}`
      : null;

  return {
    id: String(booking.id),
    bookingType,
    status,
    workshopId: String(booking.workshopId || workshop?.id || booking.requestId || ''),
    smeId: String(smeProfile?.id || booking.smeId || ''),
    smeUserId: getBookingSmeUserId(booking, workshop),
    userId: booking.userId ? String(booking.userId) : null,
    institutionId: booking.institutionId ? String(booking.institutionId) : null,
    requestedDate,
    requestedTime,
    timezone,
    schedule: {
      date: requestedDate,
      time: requestedTime
    },
    sessionDetails: booking.sessionDetails || {
      mode: String(workshop?.mode || '').toLowerCase() === 'offline' ? 'offline' : 'online',
      online:
        String(workshop?.mode || '').toLowerCase() === 'offline'
          ? null
          : {
              timezone,
              platformPreference: 'Google Meet'
            },
      offline:
        String(workshop?.mode || '').toLowerCase() === 'offline'
          ? {
              street: workshop?.location || '',
              city: '',
              state: '',
              pincode: '',
              landmark: ''
            }
          : null
    },
    objective: booking.objective || '',
    notes: booking.notes || '',
    teamSize: bookingType === 'institution' ? Number(booking.teamSize || 0) || null : null,
    joiningLink,
    canCancel: ['requested', 'confirmed'].includes(status),
    canJoin: status === 'confirmed',
    acceptedAt: booking.acceptedAt || null,
    acceptedBy: booking.acceptedBy ? String(booking.acceptedBy) : null,
    cancelledAt: booking.cancelledAt || null,
    cancelledBy: booking.cancelledBy ? String(booking.cancelledBy) : null,
    completedAt: booking.completedAt || null,
    createdAt: booking.createdAt || booking.bookingDate || nowIso(),
    updatedAt: booking.updatedAt || booking.createdAt || booking.bookingDate || nowIso(),
    workshop: {
      id: String(workshop?.id || booking.workshopId || booking.requestId || ''),
      title: workshop?.name || booking.workshopTitle || booking.title || 'Workshop Session',
      coverImage: workshop?.imageUrl || DEFAULT_WORKSHOP_IMAGE_URL,
      duration: workshop?.durationHours ? `${workshop.durationHours} hours` : '2 hours'
    },
    sme: {
      id: String(smeProfile?.id || booking.smeId || ''),
      name: smeUser?.name || 'Assigned SME'
    }
  };
}

function normalizeDateValue(value) {
  if (!value) {
    return null;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    return String(value);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

function normalizeTimeValue(value) {
  if (!value) {
    return null;
  }
  if (/^\d{2}:\d{2}$/.test(String(value))) {
    return String(value);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(11, 16);
}

function paginateBookings(items, query = {}) {
  const page = Math.max(1, parsePositiveInt(query.page, 1));
  const limit = Math.max(1, parsePositiveInt(query.limit, 10));
  const start = (page - 1) * limit;
  const content = items.slice(start, start + limit);
  const totalElements = items.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / limit));

  return {
    content,
    pageNumber: page - 1,
    pageSize: limit,
    totalElements,
    totalPages,
    first: page === 1,
    last: page >= totalPages
  };
}

function hasSlotConflict(candidateBooking, ignoreBookingId = null) {
  const candidateSmeId = String(candidateBooking.smeId || '');
  const candidateDate = String(candidateBooking.requestedDate || '');
  const candidateTime = String(candidateBooking.requestedTime || '');

  return getBookingCollection().some((booking) => {
    if (String(booking.id) === String(ignoreBookingId)) {
      return false;
    }

    const currentStatus = normalizeBookingStatus(booking.status);
    if (!['requested', 'confirmed'].includes(currentStatus)) {
      return false;
    }

    const currentResponse = buildBookingResponse(booking);
    return (
      String(currentResponse.smeId || '') === candidateSmeId &&
      String(currentResponse.requestedDate || '') === candidateDate &&
      String(currentResponse.requestedTime || '') === candidateTime
    );
  });
}

function getUserProfileById(userId) {
  const user = findUserById(userId);
  return user ? buildProfileResponse(user) : null;
}

function titleCase(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function buildWorkshopResponse(workshop, options = {}) {
  if (!workshop) {
    return null;
  }

  const canonicalStatus = normalizeWorkshopStatus(workshop.status);
  const includeSme = options.includeSme !== false;
  const smeProfile = includeSme && workshop.smeProfileId ? getSmeProfileById(workshop.smeProfileId) : null;
  const smeSummary = smeProfile ? buildSmeDirectoryRecord(smeProfile, { includeWorkshops: false }) : null;
  const categoryLabel = titleCase(String(workshop.categorySlug || 'general').replace(/-/g, ' '));
  const workshopImage = workshop.imageUrl || workshop.thumbnailUrl || DEFAULT_WORKSHOP_IMAGE_URL;
  const minPrice = Number(workshop.minPrice || 0);
  const maxPrice = Number(workshop.maxPrice || 0);
  const teamPriceMin = Number(workshop.teamPriceMin || workshop.minPrice || 0);
  const teamPriceMax = Number(workshop.teamPriceMax || workshop.maxPrice || 0);
  const individualPrice = Number(workshop.individualPrice || 0);
  const effectivePrice =
    workshop.audienceType === 'INDIVIDUAL'
      ? individualPrice
      : workshop.audienceType === 'BOTH'
        ? teamPriceMin || individualPrice
        : teamPriceMin || minPrice;

  return {
    id: String(workshop.id),
    smeProfileId: workshop.smeProfileId ? String(workshop.smeProfileId) : null,
    userId: workshop.userId ? String(workshop.userId) : null,
    name: workshop.name,
    title: workshop.name,
    description: workshop.description,
    minPrice,
    maxPrice,
    audienceType: workshop.audienceType || 'TEAM',
    individualPrice,
    teamPriceMin,
    teamPriceMax,
    includedParticipants: Number(workshop.includedParticipants || 0),
    extraParticipantRate: Number(workshop.extraParticipantRate || 0),
    negotiable: Boolean(workshop.negotiable),
    mode: workshop.mode || 'ONLINE',
    type: workshop.type || 'TECHNICAL',
    location: workshop.location || null,
    durationHours: Number(workshop.durationHours || 0),
    startDate: workshop.startDate,
    endDate: workshop.endDate,
    level: workshop.level || 'BEGINNER',
    categorySlug: workshop.categorySlug || null,
    categoryLabel,
    imageUrl: workshopImage,
    image: workshopImage,
    videoUrl: workshop.videoUrl || null,
    media: Array.isArray(workshop.media) ? workshop.media : [],
    thumbnailUrl: workshop.thumbnailUrl || workshopImage,
    galleryImages: Array.isArray(workshop.galleryImages) ? workshop.galleryImages : [],
    format: (workshop.mode || 'ONLINE') === 'ONLINE' ? 'Online' : 'In-person',
    duration: Number(workshop.durationHours || 0) ? `${Number(workshop.durationHours)} hours` : 'N/A',
    price: effectivePrice,
    originalPrice:
      workshop.audienceType === 'INDIVIDUAL'
        ? individualPrice
        : teamPriceMax || maxPrice || effectivePrice,
    nextDate: workshop.startDate || null,
    maxParticipants: Number(workshop.includedParticipants || 30) || 30,
    currentParticipants: Number(workshop.currentParticipants || 0),
    rating: Number(smeSummary?.rating || workshop.rating || 4.6),
    reviews: Number(workshop.reviews || 8),
    tags: [
      categoryLabel,
      titleCase(workshop.level || 'BEGINNER'),
      (workshop.mode || 'ONLINE') === 'ONLINE' ? 'Online' : 'In-person'
    ],
    availability: {
      dayPreference: workshop.availability?.dayPreference || 'BOTH',
      availableDays: Array.isArray(workshop.availability?.availableDays) ? workshop.availability.availableDays : [],
      preferredTimeSlots: Array.isArray(workshop.availability?.preferredTimeSlots) ? workshop.availability.preferredTimeSlots : []
    },
    status: canonicalStatus,
    adminNote: workshop.adminNote || null,
    sme: smeSummary,
    createdAt: workshop.createdAt || nowIso(),
    updatedAt: workshop.updatedAt || workshop.createdAt || nowIso()
  };
}

function buildWorkshopRequestResponse(requestItem) {
  if (!requestItem) {
    return null;
  }

  return {
    id: String(requestItem.id),
    requesterUserId: String(requestItem.requesterUserId),
    topic: requestItem.topic,
    description: requestItem.description,
    budget: Number(requestItem.budget || 0),
    preferredDate: requestItem.preferredDate,
    status: requestItem.status || 'PENDING',
    adminNote: requestItem.adminNote || null,
    reviewedBy: requestItem.reviewedBy || null,
    reviewedAt: requestItem.reviewedAt || null,
    createdAt: requestItem.createdAt || nowIso(),
    updatedAt: requestItem.updatedAt || requestItem.createdAt || nowIso()
  };
}

function buildSmeDirectoryRecord(profile, options = {}) {
  const user = findUserById(profile.userId);
  const seedProfile = user ? getUserSeedProfile(user) : {};
  const topicSlugs = getTopicNamesBySmeProfileId(profile.id).map((name) => slugifyTopic(name));
  const workshops = getWorkshopCollection().filter(
    (workshop) =>
      String(workshop.smeProfileId) === String(profile.id) &&
      normalizeWorkshopStatus(workshop.status) === 'APPROVED'
  );
  const verificationStatus = normalizeSmeVerificationStatus(profile.verificationStatus);

  return {
    id: String(profile.id),
    userId: String(profile.userId),
    fullName: user?.name || 'Unknown SME',
    email: user?.email || null,
    headline: profile.headline || null,
    bio: profile.bio || null,
    avatarUrl: profile.profileImage || seedProfile.profileImage || seedProfile.avatar || DEFAULT_AVATAR_URL,
    experienceYears: Number(profile.experienceYears || 0),
    verificationStatus,
    verifiedBadge: verificationStatus === 'VERIFIED',
    topics: topicSlugs,
    rating: Number(profile.rating || seedProfile.rating || 4.6),
    workshopCount: workshops.length,
    location: profile.location || seedProfile.location || 'India',
    responseTime: seedProfile.responseTime || 'Within 24 hours',
    languages: Array.isArray(seedProfile.languages) && seedProfile.languages.length ? seedProfile.languages : ['English'],
    linkedinUrl: profile.linkedinUrl || seedProfile.linkedinUrl || null,
    resumeUrl: profile.portfolioUrl || profile.resumeUrl || seedProfile.resumeUrl || null,
    sampleVideoUrl: seedProfile.sampleVideoUrl || null,
    certifications: Array.isArray(seedProfile.certifications)
      ? seedProfile.certifications.map((item) => item?.name).filter(Boolean)
      : verificationStatus === 'VERIFIED'
        ? ['Verified by Workshop Mantra']
        : [],
    expertise: topicSlugs.map((slug) => titleCase(slug.replace(/-/g, ' '))),
    workshops: options.includeWorkshops === false ? undefined : workshops.map((workshop) => buildWorkshopResponse(workshop, { includeSme: false }))
  };
}

server.get(`${API_PREFIX}/topics`, (_req, res) => {
  const topics = getTopics().map((topic) => ({
    id: String(topic.id),
    name: topic.name,
    slug: slugifyTopic(topic.name)
  }));

  return apiSuccess(res, topics, 'Topics fetched successfully');
});

server.get(`${API_PREFIX}/notifications/stream`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive'
  });

  registerNotificationStream(auth.user.id, res);
  sendSseEvent(res, 'connected', 'notification-stream-connected');

  const heartbeat = setInterval(() => {
    res.write(': keep-alive\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    unregisterNotificationStream(auth.user.id, res);
    res.end();
  });
});

server.get(`${API_PREFIX}/notifications`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  const unreadOnly = String(req.query.unreadOnly || '').toLowerCase() === 'true';
  const notifications = (getDb().get('notifications').value() || [])
    .filter((item) => Number(item.userId) === Number(auth.user.id))
    .map(normalizeNotificationRecord)
    .filter((item) => (unreadOnly ? !item.read : true))
    .sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0));

  return apiSuccess(res, notifications, 'Notifications fetched successfully');
});

server.patch(`${API_PREFIX}/notifications/:id/read`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  const notification = (getDb().get('notifications').find({ id: String(req.params.id) }).value())
    || (getDb().get('notifications').find({ id: Number(req.params.id) }).value())
    || null;

  if (!notification || Number(notification.userId) !== Number(auth.user.id)) {
    return apiError(res, 404, 'Notification not found', 'RESOURCE_NOT_FOUND', req.path);
  }

  getDb().get('notifications').find({ id: notification.id }).assign({
    read: true,
    isRead: true,
    readAt: notification.readAt || nowIso()
  }).write();

  const updated = (getDb().get('notifications').find({ id: notification.id }).value()) || notification;
  return apiSuccess(res, normalizeNotificationRecord(updated), 'Notification marked as read');
});

server.patch(`${API_PREFIX}/notifications/read-all`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  const now = nowIso();
  (getDb().get('notifications').value() || [])
    .filter((item) => Number(item.userId) === Number(auth.user.id) && !(item.read || item.isRead))
    .forEach((item) => {
      getDb().get('notifications').find({ id: item.id }).assign({
        read: true,
        isRead: true,
        readAt: now
      }).write();
    });

  return apiSuccess(res, null, 'All notifications marked as read');
});

server.post(`${API_PREFIX}/support-tickets`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_INDIVIDUAL', 'ROLE_INSTITUTION', 'ROLE_SME', 'ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const type = String(req.body?.type || 'GENERAL').toUpperCase();
  const subject = String(req.body?.subject || '').trim();
  const message = String(req.body?.message || '').trim();
  const priority = String(req.body?.priority || 'MEDIUM').toUpperCase();
  const allowedTypes = ['TECHNICAL', 'PAYMENT', 'ACCOUNT', 'BOOKING', 'GENERAL'];
  const allowedPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

  if (!subject || !message || !allowedTypes.includes(type) || !allowedPriorities.includes(priority)) {
    return apiError(res, 400, 'Validation error', 'VALIDATION_ERROR', req.path);
  }

  const ticket = {
    id: `sup-${Date.now()}`,
    type,
    subject,
    message,
    priority,
    status: 'OPEN',
    reporterName: auth.user.name || auth.user.email,
    reporterEmail: auth.user.email || null,
    reporterRole: String(auth.user.role || '').toLowerCase(),
    adminNote: null,
    resolvedAt: null,
    resolvedById: null,
    createdAt: nowIso(),
    updatedAt: nowIso()
  };

  getDb().get('supportTickets').push(ticket).write();

  (getDb().get('users').value() || [])
    .filter((user) => normalizeRole(user.role) === 'ROLE_ADMIN')
    .forEach((adminUser) => {
      createNotification(adminUser.id, {
        eventType: 'SUPPORT_TICKET_CREATED',
        title: 'New support ticket',
        body: `${ticket.subject} was reported by ${ticket.reporterName}.`,
        targetUrl: '/admin/support'
      });
    });

  return apiSuccess(res, buildSupportTicketResponse(ticket), 'Support ticket created successfully', 201);
});

server.get(`${BOOKING_API_PREFIX}/bookings`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  const statusFilter = String(req.query.status || '').toLowerCase();
  const search = String(req.query.search || '').trim().toLowerCase();
  const bookings = getBookingCollection()
    .filter((booking) => hasBookingAccess(booking, auth.user))
    .map(buildBookingResponse)
    .filter((booking) => (statusFilter ? booking.status === statusFilter : true))
    .filter((booking) => {
      if (!search) {
        return true;
      }
      return [booking.workshop?.title, booking.sme?.name, booking.objective, booking.notes]
        .some((field) => String(field || '').toLowerCase().includes(search));
    })
    .sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0));

  return apiSuccess(res, paginateBookings(bookings, req.query), 'Bookings fetched successfully');
});

server.get(`${BOOKING_API_PREFIX}/bookings/:id`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  const booking = findBookingById(req.params.id);
  if (!booking || !hasBookingAccess(booking, auth.user)) {
    return apiError(res, 404, 'Booking not found', 'BOOKING_NOT_FOUND', req.path);
  }

  return apiSuccess(res, buildBookingResponse(booking), 'Booking fetched successfully');
});

server.post(`${BOOKING_API_PREFIX}/bookings`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_INDIVIDUAL', 'ROLE_INSTITUTION']);
  if (!auth) {
    return;
  }

  const workshop = findWorkshopById(req.body?.workshopId);
  if (!workshop || !req.body?.requestedDate || !req.body?.requestedTime || !req.body?.timezone || !req.body?.sessionDetails) {
    return apiError(res, 400, 'Validation error', 'VALIDATION_ERROR', req.path);
  }

  const bookingType = req.body?.bookingType === 'institution' ? 'institution' : 'individual';
  const smeProfile = workshop.smeProfileId ? getSmeProfileById(workshop.smeProfileId) : null;
  const booking = {
    id: `bk_${Date.now()}`,
    bookingType,
    status: 'requested',
    workshopId: String(workshop.id),
    smeId: smeProfile?.id ? String(smeProfile.id) : String(req.body?.smeId || ''),
    smeUserId: smeProfile?.userId ? String(smeProfile.userId) : String(workshop.userId || ''),
    userId: bookingType === 'individual' ? String(auth.user.id) : null,
    institutionId: bookingType === 'institution' ? String(auth.user.id) : null,
    requestedDate: req.body.requestedDate,
    requestedTime: req.body.requestedTime,
    timezone: req.body.timezone,
    sessionDetails: req.body.sessionDetails,
    objective: req.body.objective || '',
    notes: req.body.notes || '',
    teamSize: bookingType === 'institution' ? Number(req.body.teamSize || 0) || null : null,
    individualDetails:
      bookingType === 'individual'
        ? {
            name: req.body.individualName || auth.user.name,
            email: req.body.individualEmail || auth.user.email,
            phone: req.body.individualPhone || auth.user.phone || null
          }
        : null,
    institutionDetails:
      bookingType === 'institution'
        ? {
            organizationName: req.body.organizationName || auth.user.name,
            contactPersonName: req.body.contactPersonName || auth.user.name,
            contactPersonEmail: req.body.contactPersonEmail || auth.user.email,
            contactPersonPhone: req.body.contactPersonPhone || auth.user.phone || null,
            designation: req.body.designation || null
          }
        : null,
    price: Number(workshop.maxPrice || workshop.minPrice || 0),
    currency: 'INR',
    joiningLink: null,
    acceptedAt: null,
    acceptedBy: null,
    cancelledAt: null,
    cancelledBy: null,
    completedAt: null,
    createdAt: nowIso(),
    updatedAt: nowIso()
  };

  if (hasSlotConflict(booking)) {
    return res.status(409).json({
      message: 'Slot already booked',
      code: 'SLOT_CONFLICT'
    });
  }

  getDb().get('bookings').push(booking).write();

  if (booking.smeUserId) {
    createNotification(booking.smeUserId, {
      eventType: 'BOOKING_REQUEST_CREATED',
      title: 'New booking request',
      body: `${auth.user.name} created a booking request for ${workshop.name}.`,
      targetUrl: '/sme/bookings'
    });
  }

  return res.status(201).json({
    data: buildBookingResponse(booking),
    meta: {}
  });
});

server.post(`${BOOKING_API_PREFIX}/bookings/:id/accept`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME', 'ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const booking = findBookingById(req.params.id);
  if (!booking || !hasBookingAccess(booking, auth.user)) {
    return apiError(res, 404, 'Booking not found', 'BOOKING_NOT_FOUND', req.path);
  }

  if (normalizeBookingStatus(booking.status) !== 'requested') {
    return res.status(409).json({ message: 'Invalid status transition', code: 'INVALID_STATUS_TRANSITION' });
  }

  const nextBooking = {
    ...booking,
    status: 'confirmed',
    acceptedAt: nowIso(),
    acceptedBy: String(auth.user.id),
    joiningLink: booking.joiningLink || `https://meet.workshopmantra.com/session/${booking.id}`,
    updatedAt: nowIso()
  };

  if (hasSlotConflict(nextBooking, booking.id)) {
    return res.status(409).json({ message: 'Slot already booked', code: 'SLOT_CONFLICT' });
  }

  getDb().get('bookings').find({ id: booking.id }).assign(nextBooking).write();
  const updated = findBookingById(booking.id);
  const targetUserId = booking.userId || booking.institutionId;
  if (targetUserId) {
    createNotification(targetUserId, {
      eventType: 'BOOKING_REQUEST_ACCEPTED',
      title: 'Booking accepted',
      body: `${buildBookingResponse(updated).workshop.title} has been accepted by the SME.`,
      targetUrl: '/dashboard/workshops'
    });
  }

  return res.json({ data: buildBookingResponse(updated), meta: {} });
});

server.post(`${BOOKING_API_PREFIX}/bookings/:id/reject`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME', 'ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const booking = findBookingById(req.params.id);
  if (!booking || !hasBookingAccess(booking, auth.user)) {
    return apiError(res, 404, 'Booking not found', 'BOOKING_NOT_FOUND', req.path);
  }

  if (normalizeBookingStatus(booking.status) !== 'requested') {
    return res.status(409).json({ message: 'Invalid status transition', code: 'INVALID_STATUS_TRANSITION' });
  }

  getDb().get('bookings').find({ id: booking.id }).assign({
    status: 'rejected',
    updatedAt: nowIso(),
    joiningLink: null
  }).write();

  const updated = findBookingById(booking.id);
  const targetUserId = booking.userId || booking.institutionId;
  if (targetUserId) {
    createNotification(targetUserId, {
      eventType: 'BOOKING_REQUEST_REJECTED',
      title: 'Booking rejected',
      body: `${buildBookingResponse(updated).workshop.title} was rejected by the SME.`,
      targetUrl: '/dashboard/workshops'
    });
  }

  return res.json({ data: buildBookingResponse(updated), meta: {} });
});

server.post(`${BOOKING_API_PREFIX}/bookings/:id/cancel`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  const booking = findBookingById(req.params.id);
  if (!booking || !hasBookingAccess(booking, auth.user)) {
    return apiError(res, 404, 'Booking not found', 'BOOKING_NOT_FOUND', req.path);
  }

  if (!['requested', 'confirmed'].includes(normalizeBookingStatus(booking.status))) {
    return res.status(409).json({ message: 'Invalid status transition', code: 'INVALID_STATUS_TRANSITION' });
  }

  getDb().get('bookings').find({ id: booking.id }).assign({
    status: 'cancelled',
    cancelledAt: nowIso(),
    cancelledBy: String(auth.user.id),
    joiningLink: null,
    updatedAt: nowIso()
  }).write();

  const updated = findBookingById(booking.id);
  const smeUserId = getBookingSmeUserId(updated);
  if (smeUserId && Number(smeUserId) !== Number(auth.user.id)) {
    createNotification(smeUserId, {
      eventType: 'BOOKING_CANCELLED',
      title: 'Booking cancelled',
      body: `${buildBookingResponse(updated).workshop.title} was cancelled.`,
      targetUrl: '/sme/bookings'
    });
  }

  return res.json({ data: buildBookingResponse(updated), meta: {} });
});

server.post(`${BOOKING_API_PREFIX}/bookings/:id/complete`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME', 'ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const booking = findBookingById(req.params.id);
  if (!booking || !hasBookingAccess(booking, auth.user)) {
    return apiError(res, 404, 'Booking not found', 'BOOKING_NOT_FOUND', req.path);
  }

  if (normalizeBookingStatus(booking.status) !== 'confirmed') {
    return res.status(409).json({ message: 'Invalid status transition', code: 'INVALID_STATUS_TRANSITION' });
  }

  getDb().get('bookings').find({ id: booking.id }).assign({
    status: 'completed',
    completedAt: nowIso(),
    updatedAt: nowIso()
  }).write();

  const updated = findBookingById(booking.id);
  const targetUserId = booking.userId || booking.institutionId;
  if (targetUserId) {
    createNotification(targetUserId, {
      eventType: 'BOOKING_COMPLETED',
      title: 'Workshop completed',
      body: `${buildBookingResponse(updated).workshop.title} has been marked completed.`,
      targetUrl: '/dashboard/workshops'
    });
  }

  return res.json({ data: buildBookingResponse(updated), meta: {} });
});

server.post(`${API_PREFIX}/auth/register`, (req, res) => {
  const {
    email,
    password,
    confirmPassword,
    fullName,
    phone,
    role,
    location,
    learningInterest,
    organisationType,
    contactPerson
  } = req.body || {};
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const internalRole = signupRoleToInternal(role);
  const strongPassword = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

  if (!normalizedEmail || !password || !confirmPassword || !fullName || !internalRole) {
    return apiError(res, 400, 'Validation error', 'VALIDATION_ERROR', req.path);
  }

  if (password !== confirmPassword) {
    return apiError(res, 400, 'Passwords do not match', 'VALIDATION_ERROR', req.path);
  }

  if (!strongPassword.test(password)) {
    return apiError(res, 400, 'Password does not meet strength requirements', 'VALIDATION_ERROR', req.path);
  }

  if (findUserByEmail(normalizedEmail)) {
    return apiError(res, 409, 'Email already registered', 'EMAIL_EXISTS', req.path);
  }

  const userId = getNextId('users');
  const newUser = {
    id: userId,
    name: fullName,
    email: normalizedEmail,
    phone: phone || null,
    role: internalRole,
    status: 'active',
    created_at: nowIso()
  };

  getDb().get('users').push(newUser).write();

  const initialProfile =
    internalRole === 'institution'
      ? {
          companyName: fullName,
          contactPerson: contactPerson || fullName,
          organisationType: organisationType || null,
          location: location || null,
          verificationStatus: 'pending'
        }
      : {
          location: location || null,
          learningInterest: learningInterest || null,
          verificationStatus: 'pending'
        };

  setLoginEntry(normalizedEmail, {
    email: normalizedEmail,
    password,
    response: {
      user: {
        id: userId,
        name: fullName,
        email: normalizedEmail,
        phone: phone || null,
        role: internalRole,
        roles: [internalRole],
        status: 'active',
        createdAt: nowIso(),
        profile: initialProfile
      }
    }
  });

  const session = createSession(newUser, 'LOCAL');
  setRefreshCookie(res, session.refreshToken);

  return apiSuccess(
    res,
    buildAuthPayload(newUser, session, 'LOCAL', false),
    'Registration successful',
    201
  );
});

server.post(`${API_PREFIX}/auth/login`, (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const loginEntry = findLoginEntryByEmail(normalizedEmail);

  if (!loginEntry || loginEntry.password !== password) {
    return apiError(res, 401, 'Invalid credentials', 'INVALID_CREDENTIALS', req.path);
  }

  const user = findUserByEmail(normalizedEmail);
  if (!user) {
    return apiError(res, 404, 'User not found', 'USER_NOT_FOUND', req.path);
  }

  const provider = loginEntry.response?.user?.provider?.[0] || 'LOCAL';
  const needsRoleSelection = !normalizeRole(user.role);
  const session = createSession(user, provider);
  setRefreshCookie(res, session.refreshToken);

  return apiSuccess(
    res,
    buildAuthPayload(user, session, provider, needsRoleSelection),
    'Login successful'
  );
});

server.post(`${API_PREFIX}/auth/select-role`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  const { role, phone } = req.body || {};
  const internalRole = signupRoleToInternal(role);
  if (!internalRole) {
    return apiError(res, 400, 'Validation error', 'VALIDATION_ERROR', req.path);
  }

  getDb().get('users').find({ id: auth.user.id }).assign({
    role: internalRole,
    phone: phone || auth.user.phone || null
  }).write();

  syncLoginProfile(auth.user.email, (profile) => ({
    ...profile,
    verificationStatus: profile.verificationStatus || 'pending'
  }));
  updateLoginEntry(auth.user.email, (entry) => ({
    ...entry,
    response: {
      ...entry.response,
      user: {
        ...entry.response?.user,
        role: internalRole,
        roles: [internalRole],
        phone: phone || entry.response?.user?.phone || null
      }
    }
  }));

  clearUserSessions(auth.user.id);
  const updatedUser = findUserById(auth.user.id);
  const session = createSession(updatedUser, 'GOOGLE');
  setRefreshCookie(res, session.refreshToken);

  return apiSuccess(
    res,
    buildAuthPayload(updatedUser, session, 'GOOGLE', false),
    'Role selected successfully'
  );
});

server.post(`${API_PREFIX}/auth/refresh`, (req, res) => {
  const cookies = parseCookies(req);
  const refreshToken = cookies[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
  if (!refreshToken) {
    return apiError(res, 401, 'Missing refresh token', 'UNAUTHORIZED', req.path);
  }

  const session = getDb().get('mockSessions').find({ refreshToken }).value();
  if (!session) {
    return apiError(res, 401, 'Invalid refresh token', 'UNAUTHORIZED', req.path);
  }

  const user = findUserById(session.userId);
  if (!user) {
    return apiError(res, 401, 'Invalid refresh token', 'UNAUTHORIZED', req.path);
  }

  getDb().get('mockSessions').remove({ id: session.id }).write();
  const nextSession = createSession(user, session.provider || 'LOCAL');
  setRefreshCookie(res, nextSession.refreshToken);

  return apiSuccess(
    res,
    buildAuthPayload(user, nextSession, nextSession.provider || 'LOCAL', !normalizeRole(user.role)),
    'Token refreshed successfully'
  );
});

server.post(`${API_PREFIX}/auth/logout`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  getDb().get('mockSessions').remove({ id: auth.session.id }).write();
  clearRefreshCookie(res);
  return res.status(204).end();
});

server.post(`${API_PREFIX}/auth/change-password`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  const { currentPassword, newPassword, confirmPassword } = req.body || {};
  const loginEntry = findLoginEntryByEmail(auth.user.email);
  if (!loginEntry) {
    return apiError(res, 403, 'OAuth account cannot change password', 'FORBIDDEN', req.path);
  }

  if (loginEntry.password !== currentPassword || newPassword !== confirmPassword) {
    return apiError(res, 400, 'Validation or rule violation', 'VALIDATION_ERROR', req.path);
  }

  updateLoginEntry(auth.user.email, (entry) => ({
    ...entry,
    password: newPassword
  }));
  clearUserSessions(auth.user.id);
  clearRefreshCookie(res);

  return apiSuccess(
    res,
    null,
    'Password changed successfully. Please log in again.'
  );
});

server.post(`${API_PREFIX}/auth/forgot-password`, (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (findUserByEmail(email)) {
    const token = createToken('mock_reset', email.replace(/[^a-z0-9]/gi, ''));
    getDb().get('passwordResets').push({
      id: getNextId('passwordResets'),
      email,
      token,
      used: false,
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString(),
      createdAt: nowIso()
    }).write();
  }

  return apiSuccess(
    res,
    null,
    'If this email is registered, a reset link has been sent'
  );
});

server.get(`${API_PREFIX}/auth/reset-password/validate`, (req, res) => {
  const token = req.query.token;
  const resetEntry = getDb().get('passwordResets').find({ token }).value();
  const valid = Boolean(
    resetEntry &&
      !resetEntry.used &&
      new Date(resetEntry.expiresAt).getTime() > Date.now()
  );

  return apiSuccess(
    res,
    valid ? { valid: true } : { valid: false, reason: 'expired/invalid' },
    valid ? 'Token is valid' : 'Token is invalid'
  );
});

server.post(`${API_PREFIX}/auth/reset-password`, (req, res) => {
  const { token, newPassword, confirmPassword } = req.body || {};
  const resetEntry = getDb().get('passwordResets').find({ token }).value();

  if (
    !resetEntry ||
    resetEntry.used ||
    new Date(resetEntry.expiresAt).getTime() <= Date.now() ||
    !newPassword ||
    newPassword !== confirmPassword
  ) {
    return apiError(res, 400, 'Invalid or expired token / validation error', 'VALIDATION_ERROR', req.path);
  }

  updateLoginEntry(resetEntry.email, (entry) => ({
    ...entry,
    password: newPassword
  }));
  getDb().get('passwordResets').find({ id: resetEntry.id }).assign({ used: true, usedAt: nowIso() }).write();

  const user = findUserByEmail(resetEntry.email);
  if (user) {
    clearUserSessions(user.id);
  }

  return apiSuccess(
    res,
    null,
    'Password reset successfully. Please log in.'
  );
});

server.get(`${API_PREFIX}/auth/oauth/google`, (req, res) => {
  res.redirect(302, '/oauth2/authorization/google');
});

server.get(`${API_PREFIX}/auth/oauth/github`, (req, res) => {
  res.redirect(302, '/oauth2/authorization/github');
});

server.get(`${API_PREFIX}/profile`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  return apiSuccess(res, buildProfileResponse(auth.user), 'Profile fetched successfully');
});

server.put(`${API_PREFIX}/profile`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  const updates = req.body || {};
  getDb().get('users').find({ id: auth.user.id }).assign({
    name: updates.fullName || auth.user.name,
    phone: updates.phone !== undefined ? updates.phone : auth.user.phone
  }).write();

  syncLoginProfile(auth.user.email, (profile) => {
    if (normalizeRole(auth.user.role) === 'ROLE_INSTITUTION') {
      return {
        ...profile,
        bio: updates.bio ?? profile.bio ?? null,
        companyName: updates.institutionName ?? profile.companyName ?? auth.user.name,
        registrationNumber: updates.registrationNumber ?? profile.registrationNumber ?? `REG-${auth.user.id}`,
        websiteUrl: updates.websiteUrl ?? profile.websiteUrl ?? null,
        billingAddress: {
          street: updates.addressLine1 ?? profile.billingAddress?.street ?? null,
          line2: updates.addressLine2 ?? profile.billingAddress?.line2 ?? null,
          city: updates.city ?? profile.billingAddress?.city ?? null,
          state: updates.state ?? profile.billingAddress?.state ?? null,
          country: updates.country ?? profile.billingAddress?.country ?? null,
          postalCode: updates.postalCode ?? profile.billingAddress?.postalCode ?? null
        },
        updatedAt: nowIso()
      };
    }

    return {
      ...profile,
      bio: updates.bio ?? profile.bio ?? null,
      dateOfBirth: updates.dateOfBirth ?? profile.dateOfBirth ?? null,
      gender: updates.gender ?? profile.gender ?? null,
      profession: updates.profession ?? profile.profession ?? null,
      updatedAt: nowIso()
    };
  });

  return apiSuccess(res, buildProfileResponse(findUserById(auth.user.id)), 'Profile fetched successfully');
});

server.post(`${API_PREFIX}/profile/avatar`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  const avatarUrl = `/uploads/avatars/${auth.user.id}-${Date.now()}.jpg`;
  syncLoginProfile(auth.user.email, (profile) => ({
    ...profile,
    avatar: avatarUrl,
    profileImage: avatarUrl,
    updatedAt: nowIso()
  }));

  return apiSuccess(res, { avatarUrl }, 'Avatar uploaded successfully');
});

server.get(`${API_PREFIX}/profile/:userId`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  const user = findUserById(req.params.userId);
  if (!user) {
    return apiError(res, 404, 'User not found', 'NOT_FOUND', req.path);
  }

  return apiSuccess(res, buildProfileResponse(user), 'Profile fetched successfully');
});

server.post(`${API_PREFIX}/sme/register`, (req, res) => {
  const body = req.body || {};
  const {
    fullName,
    email,
    password,
    confirmPassword,
    phone,
    businessName,
    businessType,
    location,
    expertiseSummary,
    experienceYears,
    bio,
    linkedinUrl,
    portfolioUrl,
    topicSlugs,
    documents
  } = body;

  const normalizedEmail = String(email || '').trim().toLowerCase();
  const strongPassword = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
  const normalizedDocuments = Array.isArray(documents) ? documents.filter(Boolean) : [];

  if (
    !normalizedEmail ||
    !password ||
    !confirmPassword ||
    !fullName ||
    !businessName ||
    !businessType ||
    !expertiseSummary ||
    normalizedDocuments.length === 0
  ) {
    return apiError(res, 400, 'Validation error', 'VALIDATION_ERROR', req.path);
  }

  if (password !== confirmPassword) {
    return apiError(res, 400, 'Passwords do not match', 'VALIDATION_ERROR', req.path);
  }

  if (!strongPassword.test(password)) {
    return apiError(res, 400, 'Password does not meet strength requirements', 'VALIDATION_ERROR', req.path);
  }

  if (findUserByEmail(normalizedEmail)) {
    return apiError(res, 409, 'Email already registered', 'EMAIL_EXISTS', req.path);
  }

  const userId = getNextId('users');
  const newUser = {
    id: userId,
    name: fullName,
    email: normalizedEmail,
    phone: phone || null,
    role: 'sme',
    status: 'active',
    created_at: nowIso()
  };
  getDb().get('users').push(newUser).write();

  const smeProfile = {
    id: getNextId('smeProfiles'),
    userId,
    businessName,
    businessType,
    location: location || null,
    headline: expertiseSummary.slice(0, 80) || `${fullName} SME Profile`,
    expertiseSummary,
    bio: bio || expertiseSummary,
    experienceYears: Number(experienceYears || 0),
    linkedinUrl: linkedinUrl || null,
    portfolioUrl: portfolioUrl || null,
    resumeUrl: portfolioUrl || null,
    verificationStatus: 'PENDING',
    adminNote: null,
    rating: 0,
    profileImage: DEFAULT_AVATAR_URL,
    sampleVideoUrl: null,
    createdAt: nowIso(),
    updatedAt: nowIso()
  };
  getDb().get('smeProfiles').push(smeProfile).write();

  replaceSmeTopics(smeProfile.id, Array.isArray(topicSlugs) ? topicSlugs : []);

  normalizedDocuments.forEach((document, index) => {
    getDb().get('smeDocuments').push({
      id: String(getNextId('smeDocuments')),
      smeProfileId: String(smeProfile.id),
      type: document.type || 'OTHER',
      title: document.title || `Document ${index + 1}`,
      description: document.description || null,
      fileUrl: document.fileUrl || document.url || `/uploads/sme/documents/${smeProfile.id}-${Date.now()}-${index + 1}.pdf`,
      createdAt: nowIso(),
      updatedAt: nowIso()
    }).write();
  });

  setLoginEntry(normalizedEmail, {
    email: normalizedEmail,
    password,
    response: {
      user: {
        id: userId,
        name: fullName,
        email: normalizedEmail,
        phone: phone || null,
        role: 'sme',
        roles: ['sme'],
        status: 'active',
        createdAt: nowIso(),
        profile: {
          businessName,
          businessType,
          location: location || null,
          expertiseSummary,
          bio: bio || expertiseSummary,
          portfolioUrl: portfolioUrl || null,
          linkedinUrl: linkedinUrl || null,
          verificationStatus: 'PENDING',
          avatar: DEFAULT_AVATAR_URL,
          profileImage: DEFAULT_AVATAR_URL
        }
      },
      token: `mock_sme_token_${userId}`,
      refreshToken: `mock_sme_refresh_${userId}`,
      expiresIn: 3600
    }
  });

  const session = createSession(newUser, 'LOCAL');
  setRefreshCookie(res, session.refreshToken);

  return apiSuccess(
    res,
    {
      ...buildAuthPayload(newUser, session, 'LOCAL', false),
      sme: {
        id: String(smeProfile.id),
        businessName: smeProfile.businessName,
        verificationStatus: 'PENDING',
        verifiedBadge: false
      }
    },
    'SME registration submitted successfully',
    201
  );
});

server.get(`${API_PREFIX}/admin/dashboard/stats`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const db = getDb();
  const users = db.get('users').value() || [];
  const smeProfiles = db.get('smeProfiles').value() || [];
  const bookings = db.get('bookings').value() || [];
  const payments = db.get('payments').value() || [];
  const workshopRequests = getWorkshopRequestCollection();
  const workshops = getWorkshopCollection();

  const totalRevenue = payments.reduce((sum, payment) => {
    const status = String(payment.status || '').toLowerCase();
    if (!['paid', 'completed', 'success', 'succeeded'].includes(status)) {
      return sum;
    }
    return sum + Number(payment.amount || payment.totalAmount || payment.price || 0);
  }, 0);

  const recentActivity = [
    ...bookings.slice(0, 4).map((booking) => ({
      title: booking.workshopTitle || booking.title || 'Booking activity',
      description: `Booking ${String(booking.status || 'pending').replace(/_/g, ' ')}`,
      time: booking.updatedAt || booking.createdAt || nowIso()
    })),
    ...payments.slice(0, 3).map((payment) => ({
      title: 'Payment update',
      description: `${String(payment.status || 'pending').replace(/_/g, ' ')} payment of INR ${Number(payment.amount || payment.totalAmount || 0).toLocaleString('en-IN')}`,
      time: payment.updatedAt || payment.createdAt || nowIso()
    })),
    ...workshopRequests.slice(0, 3).map((request) => ({
      title: request.topic || 'Workshop request',
      description: `Request ${String(request.status || 'pending').replace(/_/g, ' ')}`,
      time: request.updatedAt || request.createdAt || nowIso()
    }))
  ]
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .slice(0, 8);

  return apiSuccess(res, {
    totalUsers: users.length,
    activeSMEs: smeProfiles.filter((profile) => normalizeSmeVerificationStatus(profile.verificationStatus) === 'VERIFIED').length,
    pendingSMEs: smeProfiles.filter((profile) => normalizeSmeVerificationStatus(profile.verificationStatus) === 'PENDING').length,
    totalBookings: bookings.length,
    totalPayments: payments.length,
    totalRevenue,
    totalWorkshopRequests: workshopRequests.length,
    pendingWorkshopApprovals: workshops.filter((workshop) => normalizeWorkshopStatus(workshop.status) === 'PENDING').length,
    recentActivity
  }, 'Admin dashboard stats fetched successfully');
});

server.get(`${API_PREFIX}/admin/users`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const roleFilter = String(req.query.role || '').toLowerCase();
  const users = (getDb().get('users').value() || []).filter((user) =>
    roleFilter ? String(user.role || '').toLowerCase() === roleFilter : true
  );

  return apiSuccess(res, users, 'Admin users fetched successfully');
});

server.get(`${API_PREFIX}/admin/bookings`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const statusFilter = String(req.query.status || '').toLowerCase();
  const bookings = (getDb().get('bookings').value() || []).filter((booking) =>
    statusFilter ? String(booking.status || '').toLowerCase() === statusFilter : true
  );

  return apiSuccess(res, bookings, 'Admin bookings fetched successfully');
});

server.get(`${API_PREFIX}/admin/payments`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const statusFilter = String(req.query.status || '').toLowerCase();
  const payments = (getDb().get('payments').value() || []).filter((payment) =>
    statusFilter ? String(payment.status || '').toLowerCase() === statusFilter : true
  );

  return apiSuccess(res, payments, 'Admin payments fetched successfully');
});

server.get(`${API_PREFIX}/admin/analytics`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const bookings = getDb().get('bookings').value() || [];
  const payments = getDb().get('payments').value() || [];
  const smes = getDb().get('smeProfiles').value() || [];
  const users = getDb().get('users').value() || [];

  return apiSuccess(res, {
    period: req.query.period || '30d',
    totals: {
      users: users.length,
      smes: smes.length,
      bookings: bookings.length,
      revenue: payments.reduce((sum, payment) => sum + Number(payment.amount || payment.totalAmount || 0), 0)
    }
  }, 'Admin analytics fetched successfully');
});

server.get(`${API_PREFIX}/admin/support-tickets`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const requestedStatus = String(req.query.status || '').toUpperCase();
  const tickets = sortItems(
    (getDb().get('supportTickets').value() || [])
      .filter((ticket) => (requestedStatus ? String(ticket.status || '').toUpperCase() === requestedStatus : true))
      .map(buildSupportTicketResponse),
    req.query.sortBy || 'createdAt',
    req.query.sortDir || 'desc'
  );

  return apiSuccess(res, tickets, 'Support tickets fetched successfully');
});

server.patch(`${API_PREFIX}/admin/support-tickets/:id`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const ticket = (getDb().get('supportTickets').find({ id: String(req.params.id) }).value()) || null;
  if (!ticket) {
    return apiError(res, 404, 'Support ticket not found', 'RESOURCE_NOT_FOUND', req.path);
  }

  const nextStatus = String(req.body?.status || ticket.status || 'OPEN').toUpperCase();
  const allowed = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];
  if (!allowed.includes(nextStatus)) {
    return apiError(res, 400, 'Validation error', 'VALIDATION_ERROR', req.path);
  }

  getDb().get('supportTickets').find({ id: String(req.params.id) }).assign({
    status: nextStatus,
    adminNote: req.body?.adminNote ?? ticket.adminNote ?? null,
    resolvedById: nextStatus === 'RESOLVED' || nextStatus === 'IN_PROGRESS' ? String(auth.user.id) : ticket.resolvedById || null,
    resolvedAt: nextStatus === 'RESOLVED' ? nowIso() : ticket.resolvedAt || null,
    updatedAt: nowIso()
  }).write();

  return apiSuccess(
    res,
    buildSupportTicketResponse(getDb().get('supportTickets').find({ id: String(req.params.id) }).value()),
    'Support ticket updated successfully'
  );
});

server.get(`${API_PREFIX}/admin/smes`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const requestedStatus = req.query.status ? normalizeSmeVerificationStatus(req.query.status) : null;
  const smes = (getDb().get('smeProfiles').value() || [])
    .filter((profile) => (requestedStatus ? normalizeSmeVerificationStatus(profile.verificationStatus) === requestedStatus : true))
    .map((profile) => buildSmeProfileResponse(profile));

  return apiSuccess(res, smes, 'SMEs fetched successfully');
});

server.get(`${API_PREFIX}/admin/smes/:id`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const profile = getSmeProfileById(req.params.id);
  if (!profile) {
    return apiError(res, 404, 'SME not found', 'RESOURCE_NOT_FOUND', req.path);
  }

  return apiSuccess(res, buildSmeProfileResponse(profile), 'SME detail fetched successfully');
});

server.post(`${API_PREFIX}/admin/smes/:id/verify`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const profile = getSmeProfileById(req.params.id);
  if (!profile) {
    return apiError(res, 404, 'SME not found', 'RESOURCE_NOT_FOUND', req.path);
  }

  if (normalizeSmeVerificationStatus(profile.verificationStatus) !== 'PENDING') {
    return apiError(res, 400, 'Only pending SMEs can be reviewed', 'BUSINESS_RULE_VIOLATION', req.path);
  }

  const approved = Boolean(req.body?.approved);
  getDb().get('smeProfiles').find({ id: Number(profile.id) }).assign({
    verificationStatus: approved ? 'VERIFIED' : 'REJECTED',
    adminNote: req.body?.adminNote || null,
    reviewedById: Number(auth.user.id),
    reviewedAt: nowIso(),
    updatedAt: nowIso()
  }).write();

  const updatedProfile = getSmeProfileById(profile.id);
  if (updatedProfile) {
    const user = findUserById(updatedProfile.userId);
    if (user?.email) {
      syncLoginProfile(user.email, (existingProfile) => ({
        ...existingProfile,
        businessName: updatedProfile.businessName || existingProfile.businessName || null,
        businessType: updatedProfile.businessType || existingProfile.businessType || null,
        location: updatedProfile.location || existingProfile.location || null,
        expertiseSummary: updatedProfile.expertiseSummary || existingProfile.expertiseSummary || null,
        bio: updatedProfile.bio || existingProfile.bio || null,
        portfolioUrl: updatedProfile.portfolioUrl || existingProfile.portfolioUrl || null,
        linkedinUrl: updatedProfile.linkedinUrl || existingProfile.linkedinUrl || null,
        verificationStatus: normalizeSmeVerificationStatus(updatedProfile.verificationStatus),
        updatedAt: nowIso()
      }));
    }
  }

  return apiSuccess(res, buildSmeProfileResponse(updatedProfile), 'SME verification updated successfully');
});

server.post(`${API_PREFIX}/sme/applications`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_INDIVIDUAL', 'ROLE_INSTITUTION']);
  if (!auth) {
    return;
  }

  const body = req.body || {};
  const application = {
    id: String(getNextId('smeApplications')),
    userId: String(auth.user.id),
    expertiseSummary: body.expertiseSummary || '',
    experienceYears: Number(body.experienceYears || 0),
    certifications: body.certifications || null,
    portfolioUrl: body.portfolioUrl || null,
    bio: body.bio || null,
    linkedinUrl: body.linkedinUrl || null,
    topicSlugs: Array.isArray(body.topicSlugs) ? body.topicSlugs : [],
    status: 'PENDING',
    adminNote: null,
    reviewedAt: null,
    reviewedById: null,
    createdAt: nowIso(),
    updatedAt: nowIso()
  };

  getDb().get('smeApplications').push(application).write();
  return apiSuccess(res, application, 'SME application submitted');
});

server.get(`${API_PREFIX}/sme/applications/me`, (req, res) => {
  const auth = requireAuth(req, res);
  if (!auth) {
    return;
  }

  const application = (getDb().get('smeApplications').value() || [])
    .filter((item) => String(item.userId) === String(auth.user.id))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

  return apiSuccess(res, application || null, 'Latest SME application fetched');
});

server.get(`${API_PREFIX}/sme/applications`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const status = String(req.query.status || '').toUpperCase();
  const applications = (getDb().get('smeApplications').value() || []).filter((item) =>
    status ? String(item.status).toUpperCase() === status : true
  );

  return apiSuccess(res, applications, 'SME applications fetched');
});

server.post(`${API_PREFIX}/sme/applications/:id/review`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const application = getDb().get('smeApplications').find({ id: String(req.params.id) }).value();
  if (!application) {
    return apiError(res, 404, 'Resource not found', 'NOT_FOUND', req.path);
  }

  const approved = Boolean(req.body?.approved);
  const updated = {
    status: approved ? 'APPROVED' : 'REJECTED',
    adminNote: req.body?.adminNote || null,
    reviewedAt: nowIso(),
    reviewedById: String(auth.user.id),
    updatedAt: nowIso()
  };

  getDb().get('smeApplications').find({ id: String(req.params.id) }).assign(updated).write();

  if (approved) {
    const user = findUserById(application.userId);
    if (user) {
      syncUserRole(user, 'sme');

      let smeProfile = getSmeProfileByUserId(user.id);
      if (!smeProfile) {
        smeProfile = {
          id: getNextId('smeProfiles'),
          userId: Number(user.id),
          businessName: user.name,
          businessType: 'Independent Trainer',
          location: null,
          headline: application.expertiseSummary.slice(0, 80) || `${user.name} SME Profile`,
          expertiseSummary: application.expertiseSummary || '',
          bio: application.bio || application.expertiseSummary || '',
          experienceYears: Number(application.experienceYears || 0),
          linkedinUrl: application.linkedinUrl || null,
          portfolioUrl: application.portfolioUrl || null,
          resumeUrl: application.portfolioUrl || null,
          verificationStatus: 'VERIFIED',
          adminNote: req.body?.adminNote || null,
          rating: 0,
          profileImage: DEFAULT_AVATAR_URL,
          sampleVideoUrl: null,
          createdAt: nowIso(),
          updatedAt: nowIso()
        };
        getDb().get('smeProfiles').push(smeProfile).write();
      } else {
        getDb().get('smeProfiles').find({ id: Number(smeProfile.id) }).assign({
          expertiseSummary: application.expertiseSummary || smeProfile.expertiseSummary || '',
          bio: application.bio || smeProfile.bio,
          experienceYears: Number(application.experienceYears || smeProfile.experienceYears || 0),
          linkedinUrl: application.linkedinUrl || smeProfile.linkedinUrl || null,
          portfolioUrl: application.portfolioUrl || smeProfile.portfolioUrl || null,
          resumeUrl: application.portfolioUrl || smeProfile.resumeUrl || null,
          verificationStatus: 'VERIFIED',
          adminNote: req.body?.adminNote || null,
          updatedAt: nowIso()
        }).write();
      }

      const currentProfile = getSmeProfileByUserId(user.id);
      replaceSmeTopics(currentProfile.id, application.topicSlugs || []);
    }
  }

  return apiSuccess(
    res,
    getDb().get('smeApplications').find({ id: String(req.params.id) }).value(),
    'SME application reviewed'
  );
});

server.get(`${API_PREFIX}/sme/profile`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME']);
  if (!auth) {
    return;
  }

  const profile = getSmeProfileByUserId(auth.user.id);
  if (!profile) {
    return apiError(res, 404, 'Resource not found', 'NOT_FOUND', req.path);
  }

  return apiSuccess(res, buildSmeProfileResponse(profile, { user: auth.user }), 'SME profile fetched');
});

server.put(`${API_PREFIX}/sme/profile`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME']);
  if (!auth) {
    return;
  }

  const body = req.body || {};
  const normalizedDocuments = Array.isArray(body.documents) ? body.documents.filter(Boolean) : null;
  let profile = getSmeProfileByUserId(auth.user.id);

  if (!profile) {
    profile = {
      id: getNextId('smeProfiles'),
      userId: Number(auth.user.id),
      businessName: body.businessName || auth.user.name,
      businessType: body.businessType || null,
      location: body.location || null,
      headline: body.headline || `${auth.user.name} SME`,
      expertiseSummary: body.expertiseSummary || body.headline || `${auth.user.name} SME`,
      bio: body.bio || '',
      experienceYears: Number(body.experienceYears || 0),
      linkedinUrl: body.linkedinUrl || null,
      portfolioUrl: body.portfolioUrl || null,
      resumeUrl: body.portfolioUrl || null,
      sampleVideoUrl: body.sampleVideoUrl || null,
      verificationStatus: 'PENDING',
      profileImage: DEFAULT_AVATAR_URL,
      createdAt: nowIso(),
      updatedAt: nowIso()
    };
    getDb().get('smeProfiles').push(profile).write();
  } else {
    getDb().get('smeProfiles').find({ id: Number(profile.id) }).assign({
      businessName: body.businessName ?? profile.businessName ?? auth.user.name,
      businessType: body.businessType ?? profile.businessType ?? null,
      location: body.location ?? profile.location ?? null,
      headline: body.headline ?? profile.headline ?? null,
      expertiseSummary: body.expertiseSummary ?? profile.expertiseSummary ?? profile.headline ?? null,
      bio: body.bio ?? profile.bio ?? null,
      experienceYears: Number(body.experienceYears ?? profile.experienceYears ?? 0),
      linkedinUrl: body.linkedinUrl ?? profile.linkedinUrl ?? null,
      portfolioUrl: body.portfolioUrl ?? profile.portfolioUrl ?? profile.resumeUrl ?? null,
      resumeUrl: body.portfolioUrl ?? profile.resumeUrl ?? null,
      sampleVideoUrl: body.sampleVideoUrl ?? profile.sampleVideoUrl ?? null,
      updatedAt: nowIso()
    }).write();
  }

  profile = getSmeProfileByUserId(auth.user.id);

  if (Array.isArray(body.topicSlugs)) {
    replaceSmeTopics(profile.id, body.topicSlugs);
  }

  if (normalizedDocuments) {
    getDb().set(
      'smeDocuments',
      (getDb().get('smeDocuments').value() || []).filter((item) => String(item.smeProfileId) !== String(profile.id))
    ).write();

    normalizedDocuments.forEach((document, index) => {
      getDb().get('smeDocuments').push({
        id: String(getNextId('smeDocuments')),
        smeProfileId: String(profile.id),
        type: document.type || 'OTHER',
        title: document.title || `Document ${index + 1}`,
        description: document.description || null,
        fileUrl: document.fileUrl || document.url || `/uploads/sme/documents/${profile.id}-${Date.now()}-${index + 1}.pdf`,
        createdAt: nowIso(),
        updatedAt: nowIso()
      }).write();
    });
  }

  syncLoginProfile(auth.user.email, (existingProfile) => ({
    ...existingProfile,
    businessName: profile.businessName || existingProfile.businessName || auth.user.name,
    businessType: profile.businessType || existingProfile.businessType || null,
    location: profile.location || existingProfile.location || null,
    expertiseSummary: profile.expertiseSummary || existingProfile.expertiseSummary || null,
    bio: profile.bio || existingProfile.bio || null,
    portfolioUrl: profile.portfolioUrl || existingProfile.portfolioUrl || null,
    resumeUrl: profile.resumeUrl || existingProfile.resumeUrl || null,
    linkedinUrl: profile.linkedinUrl || existingProfile.linkedinUrl || null,
    sampleVideoUrl: profile.sampleVideoUrl || existingProfile.sampleVideoUrl || null,
    certifications: Array.isArray(body.certifications) ? body.certifications : existingProfile.certifications || [],
    updatedAt: nowIso()
  }));

  return apiSuccess(res, buildSmeProfileResponse(profile, { user: auth.user }), 'SME profile updated successfully');
});

server.post(`${API_PREFIX}/sme/documents`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME']);
  if (!auth) {
    return;
  }

  const profile = getSmeProfileByUserId(auth.user.id);
  if (!profile) {
    return apiError(res, 404, 'Resource not found', 'NOT_FOUND', req.path);
  }

  const body = req.body || {};
  const document = {
    id: String(getNextId('smeDocuments')),
    smeProfileId: String(profile.id),
    type: body.type || 'CERTIFICATION',
    title: body.title || 'Untitled document',
    fileUrl: `/uploads/sme/documents/${profile.id}-${Date.now()}.pdf`,
    description: body.description || null,
    createdAt: nowIso(),
    updatedAt: nowIso()
  };

  getDb().get('smeDocuments').push(document).write();
  return apiSuccess(res, document, 'SME document uploaded successfully');
});

server.get(`${API_PREFIX}/sme/documents`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME']);
  if (!auth) {
    return;
  }

  const profile = getSmeProfileByUserId(auth.user.id);
  if (!profile) {
    return apiError(res, 404, 'Resource not found', 'NOT_FOUND', req.path);
  }

  const documents = getDb().get('smeDocuments').filter({ smeProfileId: String(profile.id) }).value() || [];
  return apiSuccess(res, documents, 'SME documents fetched');
});

server.delete(`${API_PREFIX}/sme/documents/:id`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME']);
  if (!auth) {
    return;
  }

  const profile = getSmeProfileByUserId(auth.user.id);
  if (!profile) {
    return apiError(res, 404, 'Resource not found', 'NOT_FOUND', req.path);
  }

  const document = getDb().get('smeDocuments').find({ id: String(req.params.id) }).value();
  if (!document || String(document.smeProfileId) !== String(profile.id)) {
    return apiError(res, 404, 'Resource not found', 'NOT_FOUND', req.path);
  }

  getDb().get('smeDocuments').remove({ id: String(req.params.id) }).write();
  return apiSuccess(res, null, 'SME document deleted successfully');
});

server.get(`${API_PREFIX}/workshops/my`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME']);
  if (!auth) {
    return;
  }

  const profile = getSmeProfileByUserId(auth.user.id);
  if (!profile) {
    return apiError(res, 404, 'SME profile not found', 'RESOURCE_NOT_FOUND', req.path);
  }

  const workshops = sortItems(
    getWorkshopCollection()
      .filter((workshop) => String(workshop.smeProfileId) === String(profile.id))
      .map(buildWorkshopResponse),
    req.query.sortBy || 'createdAt',
    req.query.sortDir || 'desc'
  );

  return apiSuccess(res, paginate(workshops, req.query), 'My workshops fetched successfully');
});

server.post(`${API_PREFIX}/workshops`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME']);
  if (!auth) {
    return;
  }

  const profile = getSmeProfileByUserId(auth.user.id);
  const category = findTopicBySlug(req.body?.categorySlug);
  if (!profile || !req.body?.name || !req.body?.description || !category) {
    return apiError(res, 400, 'Validation error', 'VALIDATION_ERROR', req.path);
  }

  if (normalizeSmeVerificationStatus(profile.verificationStatus) !== 'VERIFIED') {
    return apiError(
      res,
      403,
      'SME verification required before creating workshops',
      'SME_NOT_VERIFIED',
      req.path
    );
  }

  const media = Array.isArray(req.body?.media) ? req.body.media : [];
  const primaryImage = req.body?.imageUrl || media.find((item) => String(item?.type || '').toUpperCase() === 'IMAGE')?.url;
  const primaryVideo = req.body?.videoUrl || media.find((item) => String(item?.type || '').toUpperCase() === 'VIDEO')?.url || null;
  const galleryImages = Array.isArray(req.body?.galleryImages) ? req.body.galleryImages.filter(Boolean) : [];
  const thumbnailUrl = req.body?.thumbnailUrl || primaryImage || galleryImages[0] || DEFAULT_WORKSHOP_IMAGE_URL;

  const workshop = {
    id: `wrk-${Date.now()}`,
    smeProfileId: String(profile.id),
    userId: String(auth.user.id),
    name: req.body.name,
    description: req.body.description,
    minPrice: Number(req.body.minPrice || 0),
    maxPrice: Number(req.body.maxPrice || 0),
    audienceType: req.body.audienceType || 'TEAM',
    individualPrice: Number(req.body.individualPrice || 0),
    teamPriceMin: Number(req.body.teamPriceMin || req.body.minPrice || 0),
    teamPriceMax: Number(req.body.teamPriceMax || req.body.maxPrice || 0),
    includedParticipants: Number(req.body.includedParticipants || 0),
    extraParticipantRate: Number(req.body.extraParticipantRate || 0),
    negotiable: Boolean(req.body.negotiable),
    mode: req.body.mode || 'ONLINE',
    type: req.body.type || 'TECHNICAL',
    location: req.body.location || null,
    durationHours: Number(req.body.durationHours || 0),
    startDate: req.body.startDate || null,
    endDate: req.body.endDate || null,
    level: req.body.level || 'BEGINNER',
    categorySlug: slugifyTopic(category.name),
    imageUrl: thumbnailUrl,
    thumbnailUrl,
    videoUrl: primaryVideo,
    media,
    galleryImages,
    availability: {
      dayPreference: req.body?.availability?.dayPreference || 'BOTH',
      availableDays: Array.isArray(req.body?.availability?.availableDays) ? req.body.availability.availableDays : [],
      preferredTimeSlots: Array.isArray(req.body?.availability?.preferredTimeSlots)
        ? req.body.availability.preferredTimeSlots
        : []
    },
    status: 'PENDING',
    adminNote: null,
    createdAt: nowIso(),
    updatedAt: nowIso()
  };

  getDb().get('workshops').push(workshop).write();
  return apiSuccess(res, buildWorkshopResponse(workshop), 'Workshop submitted for review', 201);
});

server.get(`${API_PREFIX}/workshops/:id`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME']);
  if (!auth) {
    return;
  }

  const workshop = findWorkshopById(req.params.id);
  if (!workshop) {
    return apiError(res, 404, 'Workshop not found', 'RESOURCE_NOT_FOUND', req.path);
  }

  return apiSuccess(res, buildWorkshopResponse(workshop), 'Workshop fetched successfully');
});

server.put(`${API_PREFIX}/workshops/:id`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME']);
  if (!auth) {
    return;
  }

  const workshop = findWorkshopById(req.params.id);
  const profile = getSmeProfileByUserId(auth.user.id);
  if (!workshop || !profile || String(workshop.smeProfileId) !== String(profile.id)) {
    return apiError(res, 404, 'Workshop not found', 'RESOURCE_NOT_FOUND', req.path);
  }

  const nextCategory = req.body?.categorySlug ? findTopicBySlug(req.body.categorySlug) : null;
  const updates = {
    ...workshop,
    ...req.body,
    minPrice: req.body?.minPrice !== undefined ? Number(req.body.minPrice) : workshop.minPrice,
    maxPrice: req.body?.maxPrice !== undefined ? Number(req.body.maxPrice) : workshop.maxPrice,
    durationHours: req.body?.durationHours !== undefined ? Number(req.body.durationHours) : workshop.durationHours,
    categorySlug: nextCategory ? slugifyTopic(nextCategory.name) : workshop.categorySlug,
    updatedAt: nowIso()
  };

  getDb().get('workshops').find({ id: String(req.params.id) }).assign(updates).write();
  return apiSuccess(res, buildWorkshopResponse(findWorkshopById(req.params.id)), 'Workshop updated successfully');
});

server.post(`${API_PREFIX}/workshops/:id/submit`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME']);
  if (!auth) {
    return;
  }

  const workshop = findWorkshopById(req.params.id);
  const profile = getSmeProfileByUserId(auth.user.id);
  if (!workshop || !profile || String(workshop.smeProfileId) !== String(profile.id)) {
    return apiError(res, 404, 'Workshop not found', 'RESOURCE_NOT_FOUND', req.path);
  }

  getDb().get('workshops').find({ id: String(req.params.id) }).assign({
    status: 'PENDING',
    updatedAt: nowIso()
  }).write();

  return apiSuccess(res, buildWorkshopResponse(findWorkshopById(req.params.id)), 'Workshop submitted for review');
});

server.delete(`${API_PREFIX}/workshops/:id`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME']);
  if (!auth) {
    return;
  }

  const workshop = findWorkshopById(req.params.id);
  const profile = getSmeProfileByUserId(auth.user.id);
  if (!workshop || !profile || String(workshop.smeProfileId) !== String(profile.id)) {
    return apiError(res, 404, 'Workshop not found', 'RESOURCE_NOT_FOUND', req.path);
  }

  getDb().get('workshops').remove({ id: String(req.params.id) }).write();
  return res.status(204).end();
});

server.get(`${API_PREFIX}/admin/workshops/pending-approval`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const workshops = sortItems(
    getWorkshopCollection().filter((workshop) => normalizeWorkshopStatus(workshop.status) === 'PENDING').map(buildWorkshopResponse),
    req.query.sortBy || 'createdAt',
    req.query.sortDir || 'desc'
  );

  return apiSuccess(res, paginate(workshops, req.query), 'Pending approval workshops fetched successfully');
});

server.get(`${API_PREFIX}/admin/workshops`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const status = req.query.status;
  const workshops = sortItems(
    getWorkshopCollection()
      .filter((workshop) => (status ? normalizeWorkshopStatus(workshop.status) === normalizeWorkshopStatus(status) : true))
      .map(buildWorkshopResponse),
    req.query.sortBy || 'createdAt',
    req.query.sortDir || 'desc'
  );

  return apiSuccess(res, paginate(workshops, req.query), 'Admin workshops fetched successfully');
});

server.patch(`${API_PREFIX}/admin/workshops/:id/status`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const nextStatus = normalizeWorkshopStatus(req.body?.status);
  const allowed = ['PENDING', 'APPROVED', 'REJECTED'];
  const workshop = findWorkshopById(req.params.id);
  if (!workshop || !allowed.includes(nextStatus)) {
    return apiError(res, 400, 'Validation error', 'VALIDATION_ERROR', req.path);
  }

  getDb().get('workshops').find({ id: String(req.params.id) }).assign({
    status: nextStatus,
    adminNote: req.body?.adminNote || workshop.adminNote || null,
    updatedAt: nowIso()
  }).write();

  return apiSuccess(res, buildWorkshopResponse(findWorkshopById(req.params.id)), 'Workshop status updated successfully');
});

server.post(`${API_PREFIX}/admin/workshops/:id/review`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const workshop = findWorkshopById(req.params.id);
  if (!workshop) {
    return apiError(res, 404, 'Workshop not found', 'RESOURCE_NOT_FOUND', req.path);
  }

  if (normalizeWorkshopStatus(workshop.status) !== 'PENDING') {
    return apiError(res, 400, 'Only pending workshops can be reviewed', 'BUSINESS_RULE_VIOLATION', req.path);
  }

  const approved = Boolean(req.body?.approved);
  getDb().get('workshops').find({ id: String(req.params.id) }).assign({
    status: approved ? 'APPROVED' : 'REJECTED',
    adminNote: req.body?.adminNote || null,
    updatedAt: nowIso()
  }).write();

  return apiSuccess(res, buildWorkshopResponse(findWorkshopById(req.params.id)), 'Workshop reviewed successfully');
});

server.get(`${API_PREFIX}/public/workshops/search`, (req, res) => {
  const query = String(req.query.query || '').trim().toLowerCase();
  const approved = getWorkshopCollection().filter((workshop) => {
    const smeProfile = workshop.smeProfileId ? getSmeProfileById(workshop.smeProfileId) : null;
    return normalizeWorkshopStatus(workshop.status) === 'APPROVED' && hasVerifiedBadge(smeProfile);
  });
  const filtered = query
    ? approved.filter((workshop) =>
        [workshop.name, workshop.description, workshop.categorySlug].some((field) =>
          String(field || '').toLowerCase().includes(query)
        )
      )
    : approved;

  return apiSuccess(
    res,
    paginate(sortItems(filtered.map(buildWorkshopResponse), req.query.sortBy || 'createdAt', req.query.sortDir || 'desc'), req.query),
    'Public workshops fetched successfully'
  );
});

server.get(`${API_PREFIX}/public/workshops/:id`, (req, res) => {
  const workshop = findWorkshopById(req.params.id);
  const smeProfile = workshop?.smeProfileId ? getSmeProfileById(workshop.smeProfileId) : null;
  if (!workshop || normalizeWorkshopStatus(workshop.status) !== 'APPROVED' || !hasVerifiedBadge(smeProfile)) {
    return apiError(res, 404, 'Workshop not found', 'RESOURCE_NOT_FOUND', req.path);
  }

  return apiSuccess(res, buildWorkshopResponse(workshop), 'Public workshop fetched successfully');
});

server.get(`${API_PREFIX}/public/workshops`, (req, res) => {
  const published = sortItems(
    getWorkshopCollection()
      .filter((workshop) => {
        const smeProfile = workshop.smeProfileId ? getSmeProfileById(workshop.smeProfileId) : null;
        return normalizeWorkshopStatus(workshop.status) === 'APPROVED' && hasVerifiedBadge(smeProfile);
      })
      .map(buildWorkshopResponse),
    req.query.sortBy || 'createdAt',
    req.query.sortDir || 'desc'
  );

  return apiSuccess(res, paginate(published, req.query), 'Public workshops fetched successfully');
});

server.get(`${API_PREFIX}/sme-directory/search`, (req, res) => {
  const query = String(req.query.query || '').trim().toLowerCase();
  const records = (getDb().get('smeProfiles').value() || [])
    .filter((profile) => normalizeSmeVerificationStatus(profile.verificationStatus) === 'VERIFIED')
    .map(buildSmeDirectoryRecord)
    .filter((item) =>
      [item.fullName, item.headline, item.bio, ...(item.topics || [])].some((field) =>
        String(field || '').toLowerCase().includes(query)
      )
    );

  return apiSuccess(
    res,
    paginate(sortItems(records, req.query.sortBy || 'fullName', req.query.sortDir || 'asc'), req.query),
    'SME directory search fetched successfully'
  );
});

server.get(`${API_PREFIX}/sme-directory/:id`, (req, res) => {
  const profile = getDb().get('smeProfiles').find({ id: Number(req.params.id) }).value();
  if (!profile || normalizeSmeVerificationStatus(profile.verificationStatus) !== 'VERIFIED') {
    return apiError(res, 404, 'SME not found', 'RESOURCE_NOT_FOUND', req.path);
  }

  return apiSuccess(res, buildSmeDirectoryRecord(profile), 'SME detail fetched successfully');
});

server.get(`${API_PREFIX}/sme-directory`, (req, res) => {
  const records = (getDb().get('smeProfiles').value() || [])
    .filter((profile) => normalizeSmeVerificationStatus(profile.verificationStatus) === 'VERIFIED')
    .map(buildSmeDirectoryRecord);

  return apiSuccess(
    res,
    paginate(sortItems(records, req.query.sortBy || 'fullName', req.query.sortDir || 'asc'), req.query),
    'SME directory fetched successfully'
  );
});

server.post(`${API_PREFIX}/workshop-requests`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_INDIVIDUAL', 'ROLE_INSTITUTION']);
  if (!auth) {
    return;
  }

  if (!req.body?.topic || !req.body?.description || req.body?.budget === undefined || !req.body?.preferredDate) {
    return apiError(res, 400, 'Validation error', 'VALIDATION_ERROR', req.path);
  }

  const requestItem = {
    id: `wreq-${Date.now()}`,
    requesterUserId: String(auth.user.id),
    topic: req.body.topic,
    description: req.body.description,
    budget: Number(req.body.budget || 0),
    preferredDate: req.body.preferredDate,
    status: 'PENDING',
    adminNote: null,
    reviewedBy: null,
    reviewedAt: null,
    createdAt: nowIso(),
    updatedAt: nowIso()
  };

  getDb().get('workshopRequestsBoard').push(requestItem).write();
  return apiSuccess(res, buildWorkshopRequestResponse(requestItem), 'Workshop request created successfully', 201);
});

server.get(`${API_PREFIX}/workshop-requests/visible`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_SME']);
  if (!auth) {
    return;
  }

  const requests = sortItems(
    getWorkshopRequestCollection()
      .filter((item) => item.status === 'VISIBLE_TO_SMES')
      .map(buildWorkshopRequestResponse),
    req.query.sortBy || 'createdAt',
    req.query.sortDir || 'desc'
  );

  return apiSuccess(res, paginate(requests, req.query), 'Visible workshop requests fetched successfully');
});

server.get(`${API_PREFIX}/admin/workshop-requests`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const requests = sortItems(
    getWorkshopRequestCollection().map(buildWorkshopRequestResponse),
    req.query.sortBy || 'createdAt',
    req.query.sortDir || 'desc'
  );

  return apiSuccess(res, paginate(requests, req.query), 'Admin workshop requests fetched successfully');
});

server.patch(`${API_PREFIX}/admin/workshop-requests/:id/status`, (req, res) => {
  const auth = requireAuth(req, res, ['ROLE_ADMIN']);
  if (!auth) {
    return;
  }

  const nextStatus = req.body?.status;
  const allowed = ['PENDING', 'APPROVED', 'REJECTED', 'VISIBLE_TO_SMES'];
  const requestItem = findWorkshopRequestById(req.params.id);
  if (!requestItem || !allowed.includes(nextStatus)) {
    return apiError(res, 400, 'Validation error', 'VALIDATION_ERROR', req.path);
  }

  getDb().get('workshopRequestsBoard').find({ id: String(req.params.id) }).assign({
    status: nextStatus,
    adminNote: req.body?.adminNote || null,
    reviewedBy: String(auth.user.id),
    reviewedAt: nowIso(),
    updatedAt: nowIso()
  }).write();

  return apiSuccess(
    res,
    buildWorkshopRequestResponse(findWorkshopRequestById(req.params.id)),
    'Workshop request status updated successfully'
  );
});

server.use(router);

const port = process.env.PORT || 5000;
server.listen(port, () => {
  console.log(`Workshop Mantra mock API running on http://localhost:${port}`);
});
