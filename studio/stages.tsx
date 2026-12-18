import {memo} from "react";

// Scaled from mark.svg. The yellow edge sits clear of the avatar.
export const Runway = memo(function Runway() {
  return <div className="room41 monogram42">
    <svg viewBox="4 8 37 33" focusable="false">
      <path fill="currentColor" d="M16 10h10l-7 19h19l-4 9H6z"/>
      <path fill="currentColor" d="M29 10h10l-2 6H27z"/>
      <path fill="#fffc00" d="M29 10h10l-.55 1.65h-10z"/>
      <path fill="currentColor" d="M26 19h10l-2 6H24z"/>
    </svg>
    <div className="floor42"/>
    <div className="contact41"/>
  </div>;
});

export const PortraitRoom = memo(function PortraitRoom() {
  return <div className="room41 portrait42">
    <div className="disc42"/>
    <div className="contact41"/>
  </div>;
});
