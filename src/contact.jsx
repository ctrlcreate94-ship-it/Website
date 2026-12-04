import React from "react";
import { createRoot } from "react-dom/client";
import { Contact, Footer, Header, useScrollReveal } from "./App.jsx";
import "./styles.css";

function ContactPage() {
  useScrollReveal();

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header page="contact" />
      <main id="main-content">
        <h1 className="visually-hidden">Contact Parivaar Photography</h1>
        <Contact />
      </main>
      <Footer />
    </>
  );
}

createRoot(document.getElementById("root")).render(<ContactPage />);
