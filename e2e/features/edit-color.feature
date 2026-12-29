@epic:UI_Components
@feature:Color_Editing
Feature: Edit a saved color
  As a user
  I want to change or delete a saved color
  So that I don't have to delete it and add it again

  Background:
    Given the API holds the default colors and accepts changes
    And I am on the home page

  # ---------------------------------------------------------------------------
  # Editing
  # ---------------------------------------------------------------------------

  @story:Edit_Open @severity:critical @jira:UI-1000
  Scenario: Open a saved color for editing
    When I edit the "Red" color
    Then the color picker title should be "Edit color"
    And the color name field should contain "Red"
    And the hex field should contain "#e74c3c"
    And focus should be inside the color picker

  @story:Edit_Save @severity:critical @jira:UI-1001
  Scenario: Saving the selected color updates its chip and the background
    When I edit the "Turquoise" color
    And I enter the color name "Ocean"
    And I enter the hex value "#1e90ff"
    And I submit the color picker
    Then the color picker should be closed
    And the "Ocean" color chip should be visible
    And the "Turquoise" color chip should not be visible
    And the active color text should be "#1e90ff"
    And the background color should be "rgb(30, 144, 255)"

  @story:Edit_Save @severity:normal @jira:UI-1002
  Scenario: Saving another color keeps the selection
    When I edit the "Yellow" color
    And I enter the hex value "#1e90ff"
    And I submit the color picker
    Then the color picker should be closed
    And the active color text should be "#1abc9c"

  @story:Edit_Save @severity:minor @jira:UI-1003
  Scenario: Saving without changes sends no request
    When I edit the "Red" color
    And I submit the color picker
    Then the color picker should be closed
    And 0 color update requests should have been sent

  @story:Edit_Save @severity:minor @jira:UI-1004
  Scenario: A renamed default color shows its new name
    When I edit the "Red" color
    And I enter the color name "RED"
    And I submit the color picker
    Then the "RED" color chip should be visible

  @story:Edit_Close @severity:normal @jira:UI-1005
  Scenario Outline: Leaving with the <method> discards the changes
    When I edit the "Red" color
    And I enter the color name "Draft"
    And I close the color picker with the "<method>"
    Then the color picker should be closed
    And the "Red" color chip should be visible
    And 0 color update requests should have been sent

    Examples:
      | method        |
      | close button  |
      | Cancel button |
      | Escape key    |
      | backdrop      |

  # ---------------------------------------------------------------------------
  # Validation and server errors
  # ---------------------------------------------------------------------------

  @story:Edit_Validation @severity:critical @jira:UI-1010
  Scenario: A name that another color uses is rejected
    When I edit the "Red" color
    And I enter the color name "yellow"
    And I submit the color picker
    Then I should see the color picker error '"yellow" already exists'
    And 0 color update requests should have been sent

  @story:Edit_Errors @severity:normal @jira:UI-1011
  Scenario Outline: The API rejects an update with status <status>
    Given the API rejects color updates with status <status>
    When I edit the "Red" color
    And I enter the color name "Ocean"
    And I submit the color picker
    Then I should see the color picker server error '<message>'
    And the color picker should be open

    Examples:
      | status | message                                   |
      | 404    | "Red" no longer exists.                   |
      | 409    | A color named "Ocean" already exists.     |
      | 429    | Too many requests. Try again in a moment. |
      | 500    | Server error. Please try again.           |

  # ---------------------------------------------------------------------------
  # Deleting from the edit dialog
  # ---------------------------------------------------------------------------

  @story:Edit_Delete @severity:critical @jira:UI-1020
  Scenario: Delete a color after confirming
    When I edit the "Red" color
    And I ask to delete the color
    And I confirm the deletion
    Then the color picker should be closed
    And the "Red" color chip should not be visible

  @story:Edit_Delete @severity:critical @jira:UI-1021
  Scenario: Cancelling the deletion keeps the unsaved changes
    When I edit the "Red" color
    And I enter the color name "Draft"
    And I enter the hex value "#1e90ff"
    And I ask to delete the color
    And I cancel the deletion
    Then the delete confirmation should be closed
    And the color name field should contain "Draft"
    And the hex field should contain "#1e90ff"

  @story:Edit_Delete @severity:normal @jira:UI-1022
  Scenario: A failed deletion is reported in the confirmation
    Given the API rejects color deletion with status 500
    When I edit the "Red" color
    And I ask to delete the color
    And I confirm the deletion
    Then I should see the delete error "Server error. Please try again."
    And the "Red" color chip should be visible

  # ---------------------------------------------------------------------------
  # Localisation
  # ---------------------------------------------------------------------------

  @story:Edit_i18n @severity:normal @jira:UI-1030
  Scenario Outline: The edit dialog is translated to <code>
    When I select the language "<code>"
    And I edit the "<color>" color
    Then the color picker title should be "<title>"

    Examples:
      | code | color | title         |
      | es   | Rojo  | Editar color  |
      | el   | Κόκκινο | Επεξεργασία χρώματος |
