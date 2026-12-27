import type { Schema, Struct } from '@strapi/strapi';

export interface SectionDates extends Struct.ComponentSchema {
  collectionName: 'components_section_dates';
  info: {
    description: 'A list of every date, and the climbs drawn next to each other';
    displayName: 'All dates';
    icon: 'calendar';
  };
  attributes: {
    climbsTitle: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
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
    photo: Schema.Attribute.Component<'shared.photo', false>;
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
    description: 'A card for every hike that has a date, with buttons to pick a level';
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

export interface SectionMorning extends Struct.ComponentSchema {
  collectionName: 'components_section_mornings';
  info: {
    description: 'The stops of one hike with the time the group gets there';
    displayName: 'One morning';
    icon: 'clock';
  };
  attributes: {
    text: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
    title: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
    trip: Schema.Attribute.Relation<'oneToOne', 'api::trip.trip'>;
  };
}

export interface SectionPhotos extends Struct.ComponentSchema {
  collectionName: 'components_section_photos';
  info: {
    description: 'Photos from one edge of the screen to the other';
    displayName: 'Row of photos';
    icon: 'picture';
  };
  attributes: {
    photos: Schema.Attribute.Component<'shared.photo', true> &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          max: 6;
          min: 1;
        },
        number
      >;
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
    description: 'Questions and answers, with a list of what to bring';
    displayName: 'Common questions';
    icon: 'question';
  };
  attributes: {
    bring: Schema.Attribute.Component<'trip.item', true>;
    bringTitle: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
    questions: Schema.Attribute.Component<'section.question', true>;
    text: Schema.Attribute.Text &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 500;
      }>;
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

export interface SharedFact extends Struct.ComponentSchema {
  collectionName: 'components_shared_facts';
  info: {
    description: 'A few big words and a small line under them';
    displayName: 'Short fact';
    icon: 'information';
  };
  attributes: {
    label: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 40;
      }>;
    value: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 14;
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
    isFull: Schema.Attribute.Boolean &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<false>;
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
    picture: Schema.Attribute.Enumeration<
      ['Water', 'Hat', 'Shoes', 'Snacks', 'Torch']
    > &
      Schema.Attribute.Required;
  };
}

export interface TripMap extends Struct.ComponentSchema {
  collectionName: 'components_trip_maps';
  info: {
    description: 'A map picture and the route drawn on it';
    displayName: 'Map';
    icon: 'pinMap';
  };
  attributes: {
    image: Schema.Attribute.Media<'images'> & Schema.Attribute.Required;
    line: Schema.Attribute.JSON & Schema.Attribute.Required;
  };
}

export interface TripStop extends Struct.ComponentSchema {
  collectionName: 'components_trip_stops';
  info: {
    description: 'Something worth knowing at one point along the route';
    displayName: 'Stop';
    icon: 'walk';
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
    text: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 120;
      }>;
    title: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 40;
      }>;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'section.dates': SectionDates;
      'section.guides': SectionGuides;
      'section.hikes': SectionHikes;
      'section.morning': SectionMorning;
      'section.photos': SectionPhotos;
      'section.question': SectionQuestion;
      'section.questions': SectionQuestions;
      'section.text': SectionText;
      'shared.fact': SharedFact;
      'shared.photo': SharedPhoto;
      'shared.seo': SharedSeo;
      'trip.departure': TripDeparture;
      'trip.elevation-point': TripElevationPoint;
      'trip.item': TripItem;
      'trip.map': TripMap;
      'trip.stop': TripStop;
    }
  }
}
