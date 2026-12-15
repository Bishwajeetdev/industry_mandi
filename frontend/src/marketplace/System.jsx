import React from "react";

export function Logo({dark=false}) {
  return <span className={"im-logo" + (dark ? " im-logo-dark" : "")}>
    <img src="/favicon.png" width="40" height="40" alt=""/>
    <span>Industry <b>Mandi</b></span>
  </span>
}
