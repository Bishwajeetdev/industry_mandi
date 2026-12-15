import React from "react";
import { motion, useReducedMotion, useSpring } from "motion/react";
import { Link } from "react-router-dom";

const MotionLink = motion.create(Link);
const spring = {stiffness:300,damping:24};

export const Button = React.forwardRef(
  ({ className, variant = "default", size = "default", disabled, children, ...props }, ref) => {
    const reduced = useReducedMotion();
    const x = useSpring(0,spring), y = useSpring(0,spring);
    const Control = props.to ? MotionLink : props.href ? motion.a : motion.button;
    function pull(event) {
      if (reduced || disabled || event.pointerType !== "mouse") return;
      const rect = event.currentTarget.getBoundingClientRect();
      x.set(((event.clientX-rect.left)/rect.width-.5)*12);
      y.set(((event.clientY-rect.top)/rect.height-.5)*8);
    }
    return <Control ref={ref} disabled={disabled} style={reduced?undefined:{x,y}}
      whileHover={reduced?undefined:{scale:1.02}} whileTap={reduced?undefined:{scale:.98}}
      transition={{type:"spring",...spring}} onPointerMove={pull} onPointerLeave={()=>{x.set(0);y.set(0)}}
      className={["nl-btn","nl-btn-"+variant,"nl-size-"+size,className].filter(Boolean).join(" ")}
      {...props}>{children}</Control>
  }
);
Button.displayName = "Button";
export default Button;
