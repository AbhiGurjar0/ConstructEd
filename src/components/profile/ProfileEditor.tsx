import { useEffect, useRef, useState, type FormEvent } from "react";
import { avatarColors, type Profile } from "@/lib/profile";
import { Avatar, Icon } from "./ProfileArt";
import { updateProfile } from "./useProfile";
import styles from "./profile.module.css";

export default function ProfileEditor({ profile, close }: { profile: Profile; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [color, setColor] = useState(profile.color);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!updateProfile((previous) => ({ ...previous, name, bio, color }))) {
      setFailed(true);
      return;
    }
    dialog.current?.close();
  }

  return (
    <dialog ref={dialog} className={styles.editor} aria-labelledby="editor-title" onClose={close}>
      <form onSubmit={save}>
        <div className={styles.line}>
          <h2 id="editor-title">Edit profile</h2>
          <button className={styles.iconButton} type="button" aria-label="Close" onClick={() => dialog.current?.close()}>
            <Icon name="close" />
          </button>
        </div>
        <fieldset>
          <legend>Avatar color</legend>
          {(Object.keys(avatarColors) as Profile["color"][]).map((option) => (
            <label key={option}>
              <input type="radio" name="color" aria-label={option} checked={color === option}
                onChange={() => setColor(option)} />
              <Avatar color={option} />
              <span>{option}</span>
            </label>
          ))}
        </fieldset>
        <label>
          Display name
          <input type="text" required maxLength={40} value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          Bio
          <textarea rows={3} maxLength={110} value={bio} onChange={(event) => setBio(event.target.value)} />
        </label>
        {failed && <p role="alert" className="input-error">Allow browser storage to save your profile.</p>}
        <div className={styles.actions}>
          <button className="btn" type="button" onClick={() => dialog.current?.close()}>Cancel</button>
          <button className="btn btn-primary" disabled={!name.trim()}>Save changes</button>
        </div>
      </form>
    </dialog>
  );
}
