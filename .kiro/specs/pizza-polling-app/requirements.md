# Requirements Document

## Introduction

A real-time pizza polling application that allows users to vote on whether to order pizza. The application displays live voting results with progress bars showing the percentage distribution of "Yes" and "No" votes. Users can cast one vote per session, and all voting data updates in real-time across all connected users.

## Requirements

### Requirement 1

**User Story:** As a user, I want to vote "Yes" or "No" on ordering pizza, so that I can participate in the group decision-making process.

#### Acceptance Criteria

1. WHEN a user loads the application THEN the system SHALL display two voting options: "Yes" and "No"
2. WHEN a user clicks on either "Yes" or "No" button THEN the system SHALL submit their vote to the backend
3. WHEN a user submits a vote THEN the system SHALL disable both voting buttons to prevent multiple votes
4. WHEN a user votes "Yes" THEN the system SHALL change the "Yes" button text to "Voted"
5. WHEN a user votes "No" THEN the system SHALL disable the "No" button but keep the original text

### Requirement 2

**User Story:** As a user, I want to see the total number of votes cast by all users, so that I can understand the participation level in the poll.

#### Acceptance Criteria

1. WHEN the application loads THEN the system SHALL display the current total vote count
2. WHEN any user casts a vote THEN the system SHALL update the total vote count in real-time for all connected users
3. WHEN the total vote count changes THEN the system SHALL reflect the new count immediately without requiring a page refresh

### Requirement 3

**User Story:** As a user, I want to see the percentage breakdown of "Yes" and "No" votes through progress bars, so that I can quickly understand the current voting trend.

#### Acceptance Criteria

1. WHEN votes are cast THEN the system SHALL display progress bars showing the percentage of "Yes" votes out of total votes
2. WHEN votes are cast THEN the system SHALL display progress bars showing the percentage of "No" votes out of total votes
3. WHEN any user casts a vote THEN the system SHALL update both progress bars in real-time for all connected users
4. WHEN there are zero votes THEN the system SHALL display progress bars at 0%
5. WHEN calculating percentages THEN the system SHALL ensure "Yes" percentage + "No" percentage = 100%

### Requirement 4

**User Story:** As a user, I want the voting results to update automatically when other users vote, so that I can see the most current polling data without manual refresh.

#### Acceptance Criteria

1. WHEN another user casts a vote THEN the system SHALL update the current user's view in real-time
2. WHEN real-time updates occur THEN the system SHALL update total vote count, progress bars, and percentages simultaneously
3. WHEN the connection is established THEN the system SHALL maintain a persistent connection for live updates
4. IF the real-time connection is lost THEN the system SHALL attempt to reconnect automatically

### Requirement 5

**User Story:** As a user, I want the application to have a specific layout with two voting cards and a total votes display, so that the interface matches the provided design mockup.

#### Acceptance Criteria

1. WHEN the application loads THEN the system SHALL display a centered layout with a title "Should we order pizza?"
2. WHEN displaying voting options THEN the system SHALL show two cards side by side - one for "Yes" and one for "No"
3. WHEN showing each card THEN the system SHALL include a large vote option title, a progress bar, percentage text, and a vote button
4. WHEN displaying the total votes THEN the system SHALL show a "Total votes" field prominently displaying the current count
5. WHEN showing progress bars THEN the system SHALL display them within each card showing the respective percentage of votes
6. WHEN a user votes THEN the system SHALL update the visual state of buttons and progress bars according to the design

### Requirement 6

**User Story:** As a user, I want the application to use shadcn/ui components for consistent styling, so that the interface has a professional and modern appearance.

#### Acceptance Criteria

1. WHEN building the interface THEN the system SHALL use shadcn/ui Card components for the voting sections
2. WHEN displaying buttons THEN the system SHALL use shadcn/ui Button components with appropriate variants
3. WHEN showing progress THEN the system SHALL use shadcn/ui Progress components for vote visualization
4. WHEN displaying text THEN the system SHALL use appropriate typography components from shadcn/ui
5. WHEN laying out components THEN the system SHALL use responsive design principles for different screen sizes