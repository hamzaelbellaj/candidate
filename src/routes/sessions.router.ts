import { Router } from 'express';
import { SessionStatus } from '@prisma/client';
import { prisma } from '../prisma';

const router = Router();

// GET /api/sessions
// Paramètre optionnel : ?status=OPEN|CLOSED|CANCELLED
// BUGFIX : remplace les requêtes N+1 (school + count par session) par un seul findMany avec include + _count
router.get('/', async (req, res, next) => {
  try {
    const { status } = req.query;

    const sessions = await prisma.session.findMany({
      where: status ? { status: status as SessionStatus } : undefined,
      orderBy: { startDate: 'asc' },
      include: {
        hostSchool: true,
        _count: { select: { participants: true } },
      },
    });

    const result = sessions.map(({ _count, ...session }) => ({
      ...session,
      participantCount: _count.participants,
    }));

    res.json({ data: result, total: result.length });
  } catch (error) {
    next(error);
  }
});

// GET /api/sessions/:id
// BUGFIX : retourne 404 si la session n'existe pas (avant : répondait { data: null } avec status 200)
router.get('/:id', async (req, res, next) => {
  try {
    const session = await prisma.session.findUnique({
      where: { id: req.params.id },
      include: {
        hostSchool: true,
        participants: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!session) {
      return res.status(404).json({ error: 'Session introuvable.' });
    }

    res.json({ data: session });
  } catch (error) {
    next(error);
  }
});

// GET /api/sessions/:id/stats
// Implémenté en une seule requête Prisma (zéro N+1) :
// on récupère la session + tous ses participants + leur convention + leur école d'origine en un seul JOIN.
router.get('/:id/stats', async (req, res, next) => {
  try {
    const session = await prisma.session.findUnique({
      where: { id: req.params.id },
      include: {
        participants: {
          include: {
            convention: true,
            originSchool: true,
          },
        },
      },
    });

    if (!session) {
      return res.status(404).json({ error: 'Session introuvable.' });
    }

    const participants = session.participants;
    const totalParticipants = participants.length;

    // Comptage par statut
    const byStatus = {
      registered: 0,
      cancelled: 0,
      attended: 0,
      absent: 0,
    };
    for (const p of participants) {
      if (p.status === 'REGISTERED') byStatus.registered++;
      else if (p.status === 'CANCELLED') byStatus.cancelled++;
      else if (p.status === 'ATTENDED') byStatus.attended++;
      else if (p.status === 'ABSENT') byStatus.absent++;
    }

    // Taux de convention : parmi les non-annulés, ceux avec une convention VALIDATED
    const nonCancelled = participants.filter((p) => p.status !== 'CANCELLED');
    const withValidatedConvention = nonCancelled.filter(
      (p) => p.convention?.status === 'VALIDATED'
    );
    const conventionRate =
      nonCancelled.length === 0
        ? 0
        : Math.round((withValidatedConvention.length / nonCancelled.length) * 100) / 100;

    // Top 3 écoles d'origine (participants non-annulés uniquement)
    const schoolCounts = new Map<string, { schoolName: string; count: number }>();
    for (const p of nonCancelled) {
      if (!p.originSchoolId || !p.originSchool) continue;
      const entry = schoolCounts.get(p.originSchoolId);
      if (entry) {
        entry.count++;
      } else {
        schoolCounts.set(p.originSchoolId, { schoolName: p.originSchool.name, count: 1 });
      }
    }
    const topOriginSchools = Array.from(schoolCounts.entries())
      .map(([schoolId, { schoolName, count }]) => ({ schoolId, schoolName, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    res.json({
      sessionId: session.id,
      totalParticipants,
      byStatus,
      conventionRate,
      topOriginSchools,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
