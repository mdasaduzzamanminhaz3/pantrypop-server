import { Router } from 'express';
import { UserRouters } from '../modules/users/users.route.js';
const router = Router();
const moduleRoutes = [
  {
    path: '/users',
    route: UserRouters,
  },
];
console.log("Main router loaded");
moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});
export default router;