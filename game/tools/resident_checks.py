"""Travel to a resident's island location, then use the room's real controls."""


def resident_room(page, person):
    # A witness who moves into an exhibit keeps their own conversation ID.
    # Only the building ID is used to identify the room on screen.
    building = page.evaluate('id => window.__octopi.world.entrance(id)?.id', person)
    assert building, person
    room = page.locator(f'.interior-room[data-resident="{building}"]')
    room.wait_for()
    if person != building:
        assert page.evaluate('window.__octopi.world.interior().person?.id') == person, person
    return room


def interact_inside(page, person, furniture=False):
    room = resident_room(page, person)
    assert not page.locator('.world-dialog').is_visible(), person
    room.locator('.interior-furniture' if furniture else '.interior-person').tap()
    page.wait_for_selector('.world-dialog:visible')


def visit_resident(page, person, furniture=False):
    inside = page.evaluate("""id => {
        const w = window.__octopi.world;
        const door = w.entrance(id), outside = w.find('resident', id);
        if (Boolean(door) === Boolean(outside)) throw Error('Expected exactly one location for ' + id);
        w.travel(door || outside);
        return Boolean(door);
    }""", person)
    if inside:
        interact_inside(page, person, furniture)
    else:
        assert not furniture, person
        page.wait_for_selector('.world-dialog:visible')
    return inside


def leave_building(page, person):
    # Closing a conversation, desk or puzzle returns focus to the same room.
    room = resident_room(page, person)
    room.locator('.interior-exit').click()
    room.wait_for(state='detached')
    assert not page.evaluate('window.__octopi.world.dialogOpen()')
