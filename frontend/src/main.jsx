import React from "react";
import { createRoot } from "react-dom/client";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles.css";
import "lenis/dist/lenis.css";
import "./marketplace/theme.css";
import "./marketplace/catalog.css";
import "./marketplace/compare-dock.css";
import { MotionConfig, useReducedMotion } from "motion/react";
import { ReactLenis } from "lenis/react";
import App from "./App";

const options = {lerp:.1,duration:1.2,smoothWheel:true,allowNestedScroll:true};
function Root(){
  const reduced = useReducedMotion();
  return <MotionConfig reducedMotion="user">
    {!reduced && <ReactLenis root options={options}/>}
    <App/>
  </MotionConfig>
}
createRoot(document.getElementById("root")).render(<Root/>);
