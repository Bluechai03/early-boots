import type { Schema, Struct } from '@strapi/strapi';

export interface HomepageChoice extends Struct.ComponentSchema {
  collectionName: 'components_homepage_choices';
  info: {
    description: 'A button at the top of the homepage that suggests one hike';
    displayName: 'Kind of hike';
    icon: 'heart';
  };
  attributes: {
    label: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 24;
      }>;
    picture: Schema.Attribute.Enumeration<
      ['Mountain', 'Dam', 'Palms', 'Boots', 'Lake']
    > &
      Schema.Attribute.Required;
    reason: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 100;
      }>;
    trip: Schema.Attribute.Relation<'oneToOne', 'api::trip.trip'>;
  };
}

export interface SectionClimbs extends Struct.ComponentSchema {
  collectionName: 'components_section_climbs';
  info: {
    description: 'The height chart of every hike, drawn at the same scale';
    displayName: 'Compare the climbs';
    icon: 'chartCircle';
  };
  attributes: {
    title: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
  };
}

export interface SectionGuides extends Struct.ComponentSchema {
  collectionName: 'components_section_guides';
  info: {
    description: 'Every guide and the hikes they lead';
    displayName: 'Guides';
    icon: 'user';
  };
  attributes: {
    title: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
  };
}

export interface SectionHikes extends Struct.ComponentSchema {
  collectionName: 'components_section_hikes';
  info: {
    description: 'A card for every hike that has a date';
    displayName: 'Next hikes';
    icon: 'walk';
  };
  attributes: {
    title: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
  };
}

export interface SectionQuestion extends Struct.ComponentSchema {
  collectionName: 'components_section_question_rows';
  info: {
    description: 'One question and its answer';
    displayName: 'Question';
    icon: 'question';
  };
  attributes: {
    answer: Schema.Attribute.Text & Schema.Attribute.Required;
    question: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 100;
      }>;
  };
}

export interface SectionQuestions extends Struct.ComponentSchema {
  collectionName: 'components_section_questions';
  info: {
    description: 'Questions and answers';
    displayName: 'Common questions';
    icon: 'question';
  };
  attributes: {
    questions: Schema.Attribute.Component<'section.question', true>;
    title: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
  };
}

export interface SectionText extends Struct.ComponentSchema {
  collectionName: 'components_section_texts';
  info: {
    description: 'A title and some text';
    displayName: 'Text with a title';
    icon: 'file';
  };
  attributes: {
    text: Schema.Attribute.Text & Schema.Attribute.Required;
    title: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
  };
}

export interface SharedPhoto extends Struct.ComponentSchema {
  collectionName: 'components_shared_photos';
  info: {
    description: 'A picture with its caption and the credit for whoever took it';
    displayName: 'Photo';
    icon: 'picture';
  };
  attributes: {
    caption: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
    credit: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
    creditUrl: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 300;
      }>;
    image: Schema.Attribute.Media<'images'> & Schema.Attribute.Required;
  };
}

export interface SharedSeo extends Struct.ComponentSchema {
  collectionName: 'components_shared_seos';
  info: {
    displayName: 'Search and sharing';
    icon: 'search';
  };
  attributes: {
    description: Schema.Attribute.Text &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
    title: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
  };
}

export interface TripDeparture extends Struct.ComponentSchema {
  collectionName: 'components_trip_departures';
  info: {
    description: 'Past dates disappear from the website by themselves';
    displayName: 'Date';
    icon: 'calendar';
  };
  attributes: {
    date: Schema.Attribute.Date & Schema.Attribute.Required;
    going: Schema.Attribute.Integer &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: 0;
        },
        number
      > &
      Schema.Attribute.DefaultTo<0>;
  };
}

export interface TripElevationPoint extends Struct.ComponentSchema {
  collectionName: 'components_trip_elevation_points';
  info: {
    description: 'The website draws the route profile and works out the distance from these';
    displayName: 'Height along the route';
    icon: 'chartCircle';
  };
  attributes: {
    km: Schema.Attribute.Decimal &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: 0;
        },
        number
      >;
    metres: Schema.Attribute.Integer &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: 0;
        },
        number
      >;
  };
}

export interface TripItem extends Struct.ComponentSchema {
  collectionName: 'components_trip_items';
  info: {
    displayName: 'Thing to bring';
    icon: 'shirt';
  };
  attributes: {
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 40;
      }>;
    note: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
    picture: Schema.Attribute.Enumeration<['Water', 'Hat', 'Shoes', 'Snacks']> &
      Schema.Attribute.Required;
  };
}

export interface TripMap extends Struct.ComponentSchema {
  collectionName: 'components_trip_maps';
  info: {
    description: 'The heights of the ground and the route across it';
    displayName: '3D map';
    icon: 'pinMap';
  };
  attributes: {
    terrain: Schema.Attribute.JSON & Schema.Attribute.Required;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'homepage.choice': HomepageChoice;
      'section.climbs': SectionClimbs;
      'section.guides': SectionGuides;
      'section.hikes': SectionHikes;
      'section.question': SectionQuestion;
      'section.questions': SectionQuestions;
      'section.text': SectionText;
      'shared.photo': SharedPhoto;
      'shared.seo': SharedSeo;
      'trip.departure': TripDeparture;
      'trip.elevation-point': TripElevationPoint;
      'trip.item': TripItem;
      'trip.map': TripMap;
    }
  }
}
