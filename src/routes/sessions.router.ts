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
router.get('/:id/stats', async (req, res, next) => {
  try {
    // TODO : implémenter cet endpoint
    //
    // Réponse attendue :
    // {
    //   sessionId: string,
    //   totalParticipants: number,
    //   byStatus: {
    //     registered: number,
    //     cancelled: number,
    //     attended: number,
    //     absent: number,
    //   },
    //   conventionRate: number,   // proportion de participants non-annulés avec une convention VALIDATED
    //   topOriginSchools: [       // top 3 par nombre de participants non-annulés, ordre décroissant
    //     { schoolId: string, schoolName: string, count: number }
    //   ]
    // }
    //
    // Contrainte : pas de requête N+1.

    res.status(501).json({ error: 'Not implemented' });
  } catch (error) {
    next(error);
  }
});

export default router;
