import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";

import motion from "../DialogMotion.module.css";
import css from "./Modals.module.css";
import LoginForm from "./LoginForm.jsx";
import SignupForm from "./SignupForm.jsx";
import ForgotPasswordForm from "./ForgotPasswordForm.jsx";
import ResetPasswordForm from "./ResetPasswordForm.jsx";
import HeaderIcon from "../../Header/HeaderIcon.jsx";
import iconCss from "../../Header/HeaderIconButton.module.css";

function UserAuthModal({ resetToken, onResetPasswordSuccess, children, initialMode = "login" }) {
  const [mode, setMode] = useState(resetToken ? "resetPassword" : initialMode);
  const [open, setOpen] = useState(Boolean(resetToken));

  const handleOpenChange = (nextOpen) => {
    if (nextOpen) setMode(initialMode);
    setOpen(nextOpen);
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Trigger asChild>
        {children ?? <button
          type="button"
          className={iconCss.button}
          aria-label="Open account menu"
        >
          <HeaderIcon name="user" />
        </button>}
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className={`${css.DialogOverlay} ${motion.overlay}`} />

        <Dialog.Content className={`${css.DialogContent} ${motion.panel}`}>
          {mode === "login" && (
            <LoginForm
              onLoginSuccess={() => setOpen(false)}
              onSignupClick={() => setMode("signup")}
              onForgotPasswordClick={() => setMode("forgotPassword")}
            />
          )}

          {mode === "signup" && (
            <SignupForm onLoginClick={() => setMode("login")} />
          )}

          {mode === "forgotPassword" && (
            <ForgotPasswordForm onLoginClick={() => setMode("login")} />
          )}

          {mode === "resetPassword" && (
            <ResetPasswordForm
              resetToken={resetToken}
              onSuccess={() => {
                onResetPasswordSuccess();
                setMode("login");
                setOpen(false);
              }}
            />
          )}

          <Dialog.Close asChild>
            <button type="button" className={css.close} aria-label="Close">
              <span aria-hidden="true">&times;</span>
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default UserAuthModal;
