"use client";

import { useEffect } from "react";

const TARGET = "#change-password";

/** On the account page, under the email address. Also leads “Change password” in the account menu to its button. */
export function AccountHelp() {
  useEffect(() => {
    const find = () => window.location.hash === TARGET && document.querySelector<HTMLElement>(TARGET)?.focus();
    find();
    window.addEventListener("hashchange", find);
    return () => window.removeEventListener("hashchange", find);
  }, []);
  return (
    <div className="escdu-uses escdu-account-help">
      <h3>One account for the whole Center</h3>
      <dl>
        <dt>Change password</dt>
        <dd>Press the button, type the new password twice and press Save. Do this whenever the committee changes, and tell only those who edit the website.</dd>
        <dt>Unlock account</dt>
        <dd>After several wrong passwords nobody can sign in for ten minutes. If that happens to a colleague while you are signed in, this button ends the wait. At any other time it does nothing.</dd>
        <dt>A forgotten password</dt>
        <dd>This website cannot send emails, so a password cannot be recovered by email. Keep it in a safe place. If it is lost, ask the person who looks after the website’s hosting to set a new one.</dd>
      </dl>
    </div>
  );
}
