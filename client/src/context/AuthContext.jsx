import { createContext, useContext, useState } from "react";
import { loginRequest, registerRequest } from "../services/authService";

// Context = a shared "box" that any component can read from,
// so we don't have to pass the logged-in user down through every component.
const AuthContext = createContext(null);

// When the page loads, read the saved user from the browser (if any)
const getSavedUser = () => {
  try {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  } catch (error) {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  // Passing the function (not its result) means it runs only once, at the start
  const [user, setUser] = useState(getSavedUser);

  // Saves the login in the browser and in state
  const saveLogin = (data) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
  };

  const login = async (email, password) => {
    const data = await loginRequest({ email, password });
    saveLogin(data);
    return data.user;
  };

  const register = async (formData) => {
    const data = await registerRequest(formData);
    saveLogin(data);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// A tiny shortcut so components can write useAuth() instead of useContext(AuthContext)
export const useAuth = () => useContext(AuthContext);
