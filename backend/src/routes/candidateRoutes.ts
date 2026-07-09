import express from 'express';
import { getPendingAssessments, gradeHTMLAssessment } from '../controllers/candidateController';

const router = express.Router();

router.get('/assessments', getPendingAssessments);
router.post('/grade-html', gradeHTMLAssessment);

export default router;
