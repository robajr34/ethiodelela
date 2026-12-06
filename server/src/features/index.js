import { Router } from 'express';
import authRoutes from './users/user.route.js';
import propertyRoutes from './properties/property.route.js';
import categoryRoutes from './categories/category.route.js';
import uploadRoutes from './uploads/upload.route.js';
import inquiryRoutes from './inquiries/inquiry.route.js';
import notificationRoutes from './notifications/notification.route.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/properties', propertyRoutes);
router.use('/categories', categoryRoutes);
router.use('/uploads', uploadRoutes);
router.use('/inquiries', inquiryRoutes);
router.use('/notifications', notificationRoutes);

export default router;
