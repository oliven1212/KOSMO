/// <reference types="cypress" />

// Who logs in: students on the student login page, teachers on the teacher login page
type LoginRole = 'student' | 'teacher';

declare global {
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace Cypress {
        interface Chainable {
            /** Logs in through the login modal as a seeded user. The password of every seeded user is the username */
            login(role: LoginRole, username: string): Chainable<void>;
            /** Drags a drag element (found by its aria-label) onto the drop box with the given box id */
            dragTo(label: string, boxId: string): Chainable<void>;
        }
    }
}

Cypress.Commands.add('login', (role: LoginRole, username: string): void => {
    const isTeacher = role === 'teacher';

    cy.visit(isTeacher ? '/teacher' : '/');
    cy.get('.loginButton').click();

    cy.get('dialog.loginForm').within((): void => {
        cy.get('input[type="email"]').type(`${username}@sondermark.test.dk`);
        cy.get('input[type="password"]').type(username, { log: false });
        cy.contains('button', 'Log ind').click();
    });

    // Login, the user lookup and the route guard each wait on Firestore, which is slow on the emulator's first requests
    cy.location('pathname', { timeout: 15000 }).should('eq', isTeacher ? '/teacher/home' : '/homepage');
});

Cypress.Commands.add('dragTo', (label: string, boxId: string): void => {
    cy.get(`[data-drop-box="${boxId}"]`).then(($box): void => {
        const box = $box[0]!.getBoundingClientRect();
        const target = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
        const pointer = { pointerId: 1, isPrimary: true, button: 0, eventConstructor: 'PointerEvent' };

        cy.get(`[aria-label="${label}"]`)
            .trigger('pointerdown', { ...pointer })
            .trigger('pointermove', { ...pointer, ...target, force: true })
            .trigger('pointerup', { ...pointer, ...target, force: true });
    });
});

export {};
