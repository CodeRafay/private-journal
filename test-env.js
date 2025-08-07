"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
console.log('Admin Hash:', process.env.ADMIN_PASSWORD_HASH ? 'Present' : 'Missing');
console.log('Viewer Hash:', process.env.VIEWER_PASSWORD_HASH ? 'Present' : 'Missing');
