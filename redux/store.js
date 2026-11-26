import { configureStore } from "@reduxjs/toolkit";

import { usersReducer } from "./users/slice";
import { productsReducer } from "./products/slice";
import { profileReducer } from "./profile/slice";
import { submissionsReducer } from './submissions/slice.js';
import { notificationsReducer } from './notifications/slice.js';

const store = configureStore({
    reducer: {
        users: usersReducer,
        products: productsReducer,
        profile: profileReducer,
        submissions: submissionsReducer,
        notifications: notificationsReducer
    }
})

export default store
