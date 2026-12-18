import { UserController } from "./users.controller.js";
import express from 'express'
const router = express.Router()
router.get("/",UserController.getAllUsers)

export const UserRouters = router;