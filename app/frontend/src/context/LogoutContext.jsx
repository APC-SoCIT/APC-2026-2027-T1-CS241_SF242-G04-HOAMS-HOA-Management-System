import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useAuth } from "./AuthContext.jsx";
import LoadingScreen from "../components/ui/loading-screen.jsx";

const LogoutContext = createContext(null);

export function LogoutProvider({ children }) {
  const { handleLogout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const inFlightRef = useRef(false);

  const logout = useCallback(async () => {
    if (inFlightRef.current) return; // ignore double clicks
    inFlightRef.current = true;
    setIsLoggingOut(true);

    try {
      await handleLogout();
    } finally {
      inFlightRef.current = false;
      setIsLoggingOut(false);
    }
  }, [handleLogout]);

  // Freeze the app behind the overlay (pointer, keyboard, scroll)
  useEffect(() => {
    if (!isLoggingOut) return;

    const root = document.getElementById("root");
    const previousOverflow = document.body.style.overflow;

    root?.setAttribute("inert", "");
    document.body.style.overflow = "hidden";

    return () => {
      root?.removeAttribute("inert");
      document.body.style.overflow = previousOverflow;
    };
  }, [isLoggingOut]);

  const value = useMemo(
    () => ({ logout, isLoggingOut }),
    [logout, isLoggingOut]
  );

  return (
    <LogoutContext.Provider value={value}>
      {children}

      {isLoggingOut &&
        createPortal(
          <div
            role="alertdialog"
            aria-modal="true"
            aria-busy="true"
            aria-label="Logging out"
            className="fixed inset-0 z-[300] flex cursor-wait items-center justify-center bg-white/90 backdrop-blur-sm"
          >
            <LoadingScreen
              message="Logging out..."
              subMessage="Please wait while we sign you out."
            />
          </div>,
          document.body
        )}
    </LogoutContext.Provider>
  );
}

export function useLogout() {
  const context = useContext(LogoutContext);
  if (!context) {
    throw new Error("useLogout must be used inside <LogoutProvider>");
  }
  return context;
}
