import { Router } from 'express';
import authRoutes from './users/user.route.js';
import propertyRoutes from './properties/property.route.js';
import categoryRoutes from './categories/category.route.js';
import inquiryRoutes from './inquiries/inquiry.route.js';
import notificationRoutes from './notifications/notification.route.js';
import dashboardRoutes from './dashboard/dashboard.route.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/properties', propertyRoutes);
router.use('/categories', categoryRoutes);
router.use('/inquiries', inquiryRoutes);
router.use('/notifications', notificationRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
