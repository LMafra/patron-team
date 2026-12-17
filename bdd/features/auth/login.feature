@e2e @smoke
Feature: Open app
  As organizer
  I want the queue without a login screen
  So I can register players immediately

  Scenario: App opens on the queue
    Given I open Arjen application
    Then authentication should be resolved for current environment
