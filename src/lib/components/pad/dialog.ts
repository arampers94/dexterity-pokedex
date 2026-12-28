/** The one dialog element. The layout owns it, the data pad fills it. */
export let dlg: HTMLDialogElement;
export const bindDialog = (el: HTMLDialogElement) => void (dlg = el);
